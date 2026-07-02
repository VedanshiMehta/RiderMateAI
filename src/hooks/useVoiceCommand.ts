import { useEffect, useState, useCallback, useRef } from 'react';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useRouter, usePathname } from 'expo-router';
import { Platform } from 'react-native';

export function useVoiceCommand() {
  const router = useRouter();
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  const stopListening = useCallback(() => {
    try {
      ExpoSpeechRecognitionModule.stop();
      setIsListening(false);
    } catch (e: any) {
      console.error('Voice stop error:', e);
    }
  }, []);

  useEffect(() => {
    pathnameRef.current = pathname;
    
    // If user explicitly navigates to voice screen, kill background listener
    if (pathname === '/voice') {
      stopListening();
    }
  }, [pathname, stopListening]);

  const startListening = useCallback(async () => {
    // DO NOT start the global background listener if we are actively on the Voice UI screen
    if (pathnameRef.current === '/voice') {
      return;
    }

    try {
      setError(null);
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (perm.status !== 'granted') {
        setError('Microphone permission not granted');
        return;
      }

      ExpoSpeechRecognitionModule.start({
        lang: 'en-US',
        continuous: false, // Prevents Audio Engine overload, relies on auto-restart
      });
      setIsListening(true);
    } catch (e: any) {
      console.error('Voice start error:', e);
      setError(e.message);
      setIsListening(false);
    }
  }, [pathname]);



  // Events
  useSpeechRecognitionEvent('start', () => setIsListening(true));
  
  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
    // Restart to simulate continuous wake word detection (unless on voice screen)
    if (Platform.OS === 'android' && pathnameRef.current !== '/voice') {
      setTimeout(startListening, 500);
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    // Suppress expected polling errors so they don't spam the console
    const silentErrors = ['no-speech', 'network', 'speech-timeout', 'client', 'unknown'];
    if (!silentErrors.includes(event.error)) {
      console.warn('Speech Engine:', event.message);
    }
    
    setIsListening(false);
    
    // Always aggressively restart on Android to simulate wake-word loop
    if (Platform.OS === 'android' && pathnameRef.current !== '/voice') {
      setTimeout(startListening, 500);
    }
  });

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript?.toLowerCase() || '';
    console.log('Recognized speech:', text);
    
    // Wake Word detection (only if we aren't already on the voice screen)
    if (pathnameRef.current !== '/voice' && (text.includes('hey rider') || text.includes('hey ryder'))) {
      stopListening(); // Stop listening before navigating
      router.push('/(voice)/voice' as never);
    }
  });

  useEffect(() => {
    // Auto-start on mount
    startListening();

    return () => {
      stopListening();
    };
  }, [startListening, stopListening]);

  return { isListening, error, startListening, stopListening };
}
