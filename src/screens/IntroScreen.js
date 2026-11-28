import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, View } from 'react-native';

const { width, height } = Dimensions.get('window');

export default function IntroScreen({ navigation }) {
  // Animation values
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.5)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(20)).current;
  const progressWidth = useRef(new Animated.Value(0)).current;
  const orbScale1 = useRef(new Animated.Value(1)).current;
  const orbScale2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Background orb pulsing animations
    Animated.loop(
      Animated.sequence([
        Animated.timing(orbScale1, { toValue: 1.2, duration: 4000, useNativeDriver: true }),
        Animated.timing(orbScale1, { toValue: 1, duration: 4000, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(orbScale2, { toValue: 1.3, duration: 5000, delay: 1000, useNativeDriver: true }),
        Animated.timing(orbScale2, { toValue: 1, duration: 5000, useNativeDriver: true }),
      ])
    ).start();

    // Main entrance animations
    const startAnimations = () => {
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.spring(logoScale, { toValue: 1, tension: 40, friction: 8, useNativeDriver: true }),
      ]).start();

      setTimeout(() => {
        Animated.parallel([
          Animated.timing(textOpacity, { toValue: 1, duration: 800, useNativeDriver: true }),
          Animated.timing(textTranslateY, { toValue: 0, duration: 800, useNativeDriver: true }),
        ]).start();
      }, 600);

      Animated.timing(progressWidth, {
        toValue: width * 0.5,
        duration: 3500,
        useNativeDriver: false,
      }).start();
    };

    startAnimations();

    const timer = setTimeout(() => {
      navigation.replace('Login');
    }, 4000);

    return () => clearTimeout(timer);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#4f46e5" />
      
      {/* Dynamic Background Orbs */}
      <Animated.View style={[styles.orb1, { transform: [{ scale: orbScale1 }] }]} />
      <Animated.View style={[styles.orb2, { transform: [{ scale: orbScale2 }] }]} />
      
      {/* Glass Overlay */}
      <View style={styles.glassOverlay} />

      <View style={styles.content}>
        <Animated.View style={[styles.logoContainer, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}>
          <View style={styles.logoWrapper}>
            <View style={styles.iconPlaceholder}>
              <Text style={styles.logoLetter}>N</Text>
            </View>
            <View style={styles.logoRings}>
              <View style={styles.ring1} />
              <View style={styles.ring2} />
            </View>
          </View>
        </Animated.View>

        <Animated.View style={[styles.textContainer, { opacity: textOpacity, transform: [{ translateY: textTranslateY }] }]}>
          <Text style={styles.appName}>NovaStore</Text>
          <Text style={styles.slogan}>Khám phá Công nghệ Tương lai</Text>
        </Animated.View>

        {/* Loading Indicator */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBackground}>
            <Animated.View style={[styles.progressBar, { width: progressWidth }]} />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Dark slate background
    overflow: 'hidden',
  },
  orb1: {
    position: 'absolute',
    top: -height * 0.1,
    left: -width * 0.2,
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: '#4f46e5', // Indigo
    opacity: 0.4,
  },
  orb2: {
    position: 'absolute',
    bottom: -height * 0.1,
    right: -width * 0.3,
    width: width,
    height: width,
    borderRadius: width * 0.5,
    backgroundColor: '#9333ea', // Purple
    opacity: 0.3,
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  logoContainer: {
    marginBottom: 40,
  },
  logoWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 140,
    height: 140,
  },
  iconPlaceholder: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 10,
  },
  logoLetter: {
    fontSize: 50,
    fontWeight: '900',
    color: '#4f46e5',
  },
  logoRings: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring1: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  ring2: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderStyle: 'dashed',
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 50,
  },
  appName: {
    fontSize: 38,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: 1,
    marginBottom: 8,
  },
  slogan: {
    fontSize: 15,
    color: '#94a3b8',
    letterSpacing: 0.5,
    fontWeight: '500',
  },
  progressContainer: {
    position: 'absolute',
    bottom: height * 0.15,
    alignItems: 'center',
    width: '100%',
  },
  progressBackground: {
    width: width * 0.5,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#818cf8', // Light Indigo
    borderRadius: 2,
  },
});
