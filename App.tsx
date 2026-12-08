import React, { createContext, useContext, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, SafeAreaView,
  ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";

type Role = "user" | "admin";
type User = { name: string; email: string; role: Role };
type AuthContextType = {
  user: User | null; ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};
const AuthContext = createContext<AuthContextType | null>(null);
const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Auth context missing");
  return value;
};

const USERS_KEY = "accessflow_users";
const SESSION_KEY = "accessflow_session";

async function getUsers(): Promise<any[]> {
  return JSON.parse((await AsyncStorage.getItem(USERS_KEY)) || "[]");
}
function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const session = await AsyncStorage.getItem(SESSION_KEY);
        if (session) setUser(JSON.parse(session));
      } finally { setReady(true); }
    })();
  }, []);

  const login = async (email: string, password: string) => {
    const users = await getUsers();
    const match = users.find(u => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password);
    if (!match) throw new Error("Email or password is incorrect.");
    const session: User = { name: match.name, email: match.email, role: match.role };
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
    setUser(session);
  };

  const register = async (name: string, email: string, password: string) => {
    if (!name.trim()) throw new Error("Please enter your name.");
    if (!validEmail(email)) throw new Error("Enter a valid email address.");
    if (password.length < 6) throw new Error("Password must be at least 6 characters.");
    const users = await getUsers();
    if (users.some(u => u.email.toLowerCase() === email.trim().toLowerCase()))
      throw new Error("An account with this email already exists.");
    // Public sign-up always creates a standard user. Never allow role selection here.
    const newUser = { name: name.trim(), email: email.trim().toLowerCase(), password, role: "user" as Role };
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]));
    await login(email, password);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, ready, login, register, logout }}>{children}</AuthContext.Provider>;
}

function Button({ title, onPress, secondary = false }: { title: string; onPress: () => void; secondary?: boolean }) {
  return <TouchableOpacity style={[styles.button, secondary && styles.secondaryButton]} onPress={onPress}>
    <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{title}</Text>
  </TouchableOpacity>;
}
function Field(props: { label: string; value: string; onChangeText: (s: string) => void; secure?: boolean; keyboard?: any }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{props.label}</Text>
    <TextInput value={props.value} onChangeText={props.onChangeText} secureTextEntry={props.secure}
      keyboardType={props.keyboard || "default"} autoCapitalize="none" style={styles.input} placeholder={props.label} />
  </View>;
}
function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return <View style={styles.header}><Text style={styles.logo}>AccessFlow</Text><Text style={styles.heading}>{title}</Text><Text style={styles.subheading}>{subtitle}</Text></View>;
}

function AppScreens() {
  const { user, ready, login, register, logout } = useAuth();
  const [screen, setScreen] = useState("welcome");
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (!ready) return <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;
  if (user) return <Dashboard user={user} logout={logout} />;
  const showError = (e: any) => Alert.alert("Unable to continue", e?.message || "Something went wrong.");

  if (screen === "welcome") return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}>
    <Header title="Welcome aboard" subtitle="A simple, secure starting point for your app." />
    <View style={styles.hero}><Text style={styles.heroEmoji}>✨</Text><Text style={styles.heroTitle}>Your workspace, your access</Text><Text style={styles.body}>Complete onboarding, create an account, and get a dashboard based on your role.</Text></View>
    <Button title="Get started" onPress={() => setScreen("onboarding")} />
    <Button title="I already have an account · Sign in" secondary onPress={() => setScreen("login")} />
  </ScrollView></SafeAreaView>;

  if (screen === "onboarding") return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}>
    <Header title={`Step ${step + 1} of 3`} subtitle={["Welcome to AccessFlow","Your account stays yours","Role-based access"][step]} />
    <View style={styles.hero}><Text style={styles.heroEmoji}>{["🚀","🔐","🧭"][step]}</Text><Text style={styles.heroTitle}>{["Get started quickly","Sign in securely","See the right dashboard"][step]}</Text><Text style={styles.body}>{["A short introduction helps you understand the app before creating your account.","Create an account with your email. This demo stores data locally on this device.","Regular users see their user dashboard. Admin access is restricted to accounts assigned the admin role."][step]}</Text></View>
    <View style={styles.dots}><Text style={styles.dotText}>{step + 1} / 3</Text></View>
    <Button title={step < 2 ? "Continue" : "Create my account"} onPress={() => step < 2 ? setStep(step + 1) : setScreen("register")} />
    <Button title="Skip intro" secondary onPress={() => setScreen("register")} />
  </ScrollView></SafeAreaView>;

  return <SafeAreaView style={styles.container}><KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}><ScrollView contentContainerStyle={styles.content}>
    <Header title={screen === "login" ? "Sign in" : "Create account"} subtitle={screen === "login" ? "Welcome back. Enter your details." : "Join AccessFlow in a few simple steps."} />
    {screen === "register" && <Field label="Full name" value={name} onChangeText={setName} />}
    <Field label="Email address" value={email} onChangeText={setEmail} keyboard="email-address" />
    <Field label="Password (6+ characters)" value={password} onChangeText={setPassword} secure />
    <Button title={screen === "login" ? "Sign in" : "Create account"} onPress={async () => {
      try { screen === "login" ? await login(email, password) : await register(name, email, password); }
      catch (e) { showError(e); }
    }} />
    <Button title={screen === "login" ? "Create a new account" : "Already registered? Sign in"} secondary onPress={() => setScreen(screen === "login" ? "register" : "login")} />
    <Button title="Back to welcome" secondary onPress={() => setScreen("welcome")} />
    <Text style={styles.note}>Demo only: local storage is not production authentication. Use a secure backend for real users.</Text>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

function Dashboard({ user, logout }: { user: User; logout: () => Promise<void> }) {
  const isAdmin = user.role === "admin";
  return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}>
    <Header title={`Hello, ${user.name}`} subtitle="You're signed in. Your role controls the content below." />
    <View style={styles.rolePill}><Text style={styles.roleText}>{isAdmin ? "ADMIN ACCESS" : "STANDARD USER"}</Text></View>
    <View style={styles.card}><Text style={styles.cardTitle}>My dashboard</Text><Text style={styles.body}>Your account is authenticated and your session is active.</Text><Text style={styles.body}>Email: {user.email}</Text><Text style={styles.body}>Role: {user.role}</Text></View>
    {isAdmin ? <View style={styles.card}><Text style={styles.cardTitle}>Admin area 🔑</Text><Text style={styles.body}>This protected section is visible only to users whose role is admin.</Text><Text style={styles.body}>• Manage app settings</Text><Text style={styles.body}>• View user access overview</Text><Text style={styles.body}>• Admin tools placeholder</Text></View>
      : <View style={styles.card}><Text style={styles.cardTitle}>User area 🌱</Text><Text style={styles.body}>• View your profile</Text><Text style={styles.body}>• Access standard features</Text><Text style={styles.body}>• Update your account (demo placeholder)</Text></View>}
    <Button title="Sign out" onPress={logout} />
  </ScrollView></SafeAreaView>;
}

export default function App() {
  return <AuthProvider><StatusBar style="dark" /><AppScreens /></AuthProvider>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f7ff" },
  content: { flexGrow: 1, padding: 24, justifyContent: "center" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: { marginBottom: 24 },
  logo: { color: "#4f46e5", fontWeight: "800", fontSize: 15, marginBottom: 14, letterSpacing: 1 },
  heading: { fontSize: 30, fontWeight: "800", color: "#15172b", marginBottom: 8 },
  subheading: { color: "#666a80", fontSize: 16, lineHeight: 23 },
  hero: { backgroundColor: "#e8eaff", padding: 24, borderRadius: 22, marginBottom: 24 },
  heroEmoji: { fontSize: 42, marginBottom: 14 },
  heroTitle: { fontSize: 22, fontWeight: "700", color: "#20234a", marginBottom: 10 },
  body: { color: "#5e6278", fontSize: 15, lineHeight: 23, marginTop: 7 },
  button: { backgroundColor: "#4f46e5", paddingVertical: 16, paddingHorizontal: 18, borderRadius: 14, alignItems: "center", marginTop: 12 },
  buttonText: { color: "white", fontWeight: "700", fontSize: 16 },
  secondaryButton: { backgroundColor: "white", borderWidth: 1, borderColor: "#d9dcf4" },
  secondaryText: { color: "#4f46e5" },
  field: { marginBottom: 14 },
  label: { color: "#30334b", fontWeight: "600", marginBottom: 7 },
  input: { backgroundColor: "white", borderColor: "#d9dcf4", borderWidth: 1, borderRadius: 12, padding: 15, fontSize: 16 },
  note: { color: "#777b91", fontSize: 12, lineHeight: 18, marginTop: 20 },
  dots: { alignItems: "center", marginBottom: 12 },
  dotText: { color: "#4f46e5", fontWeight: "700" },
  rolePill: { alignSelf: "flex-start", backgroundColor: "#e1e4ff", paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, marginBottom: 18 },
  roleText: { color: "#4f46e5", fontWeight: "800", fontSize: 12 },
  card: { backgroundColor: "white", borderRadius: 18, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: "#eceeff" },
  cardTitle: { fontSize: 20, fontWeight: "700", color: "#20234a", marginBottom: 8 }
});