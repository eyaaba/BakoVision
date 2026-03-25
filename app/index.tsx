import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const [secure, setSecure] = useState(true);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    let valid = true;

    const trimmedEmail = email.trim();
    const trimmedPassword = password.trim();

    setEmailError('');
    setPasswordError('');

    if (!trimmedEmail) {
      setEmailError('Email is required');
      valid = false;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        setEmailError('Enter a valid email address');
        valid = false;
      }
    }

    if (!trimmedPassword) {
      setPasswordError('Password is required');
      valid = false;
    } 

    return valid;
  };

  const login = async () => {
    if (!validate()) return;

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });

      if (error) throw error;

      const user = data.user;
      if (!user) {
        setPasswordError('Invalid email or password');
        return;
      }

      const role = user.user_metadata?.role || 'staff';

      if (role === 'admin') {
        router.replace('/admin/home');
      } else {
        router.replace('/staff/home');
      }

    } catch (e: any) {
      setPasswordError('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Image
        source={require('../assets/images/bako_logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />

      <Text style={styles.title}>Welcome to BakoVision </Text>

      {/* EMAIL FIELD */}
      <TextInput
        style={[
          styles.input,
          emailError ? styles.errorBorder : null,
        ]}
        placeholder="Email"
        placeholderTextColor="#2C3E3A"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      {emailError ? <Text style={styles.errorText}>{emailError}</Text> : null}

      {/* PASSWORD FIELD */}
<View>
  <TextInput
    style={[
      styles.input,
      passwordError ? styles.errorBorder : null,
    ]}
    placeholder="Password"
    placeholderTextColor="#2C3E3A"
    value={password}
    onChangeText={setPassword}
    secureTextEntry={secure}
  />

  <TouchableOpacity
    style={styles.eyeButton}
    onPress={() => setSecure(!secure)}
  >
    <Ionicons
      name={secure ? 'eye-off-outline' : 'eye-outline'}
      size={22}
      color="#2C3E3A"
    />
    </TouchableOpacity>
  </View>

      {passwordError ? (
        <Text style={styles.errorText}>{passwordError}</Text>
      ) : null}

      <TouchableOpacity
        style={[styles.button, loading && { opacity: 0.7 }]}
        onPress={login}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? 'Logging in...' : 'Login'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ecece4',
    justifyContent: 'center',
    padding: 20,
  },
  logo: {
    height: 120,
    width: 200,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E3A',
    textAlign: 'center',
    marginBottom: 30,
  },
  input: {
    height: 50,
    borderColor: '#2C3E3A',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 5,
    color: '#2C3E3A',
  },
  errorBorder: {
    borderColor: 'red',
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
    marginLeft: 5,
  },
  button: {
    height: 50,
    borderRadius: 12,
    backgroundColor: '#2C3E3A',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  eyeButton: {
    position: 'absolute',
    right: 15,
    top: 14,
  },
});