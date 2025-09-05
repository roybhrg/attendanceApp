import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Dimensions,
  Alert,
} from 'react-native';
import { Check, Calendar, Clock, TrendingUp } from 'lucide-react-native';
import { useFonts, Inter_400Regular, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function TodayScreen() {
  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
    'Inter-Bold': Inter_700Bold,
  });

  const [isPresent, setIsPresent] = useState<boolean | null>(null);
  const [checkAnimation] = useState(new Animated.Value(0));
  const [currentTime, setCurrentTime] = useState(new Date());
  const [weekStreak, setWeekStreak] = useState(0);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadTodayAttendance();
    calculateWeekStreak();
    
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const loadTodayAttendance = async () => {
    try {
      const attendanceData = await AsyncStorage.getItem('attendance');
      if (attendanceData) {
        const attendance = JSON.parse(attendanceData);
        setIsPresent(attendance[today] || null);
      }
    } catch (error) {
      console.error('Error loading attendance:', error);
    }
  };

  const calculateWeekStreak = async () => {
    try {
      const attendanceData = await AsyncStorage.getItem('attendance');
      if (attendanceData) {
        const attendance = JSON.parse(attendanceData);
        let streak = 0;
        const currentDate = new Date();
        
        for (let i = 0; i < 7; i++) {
          const date = new Date(currentDate);
          date.setDate(currentDate.getDate() - i);
          const dateKey = date.toISOString().split('T')[0];
          
          if (attendance[dateKey] === true) {
            streak++;
          } else {
            break;
          }
        }
        setWeekStreak(streak);
      }
    } catch (error) {
      console.error('Error calculating streak:', error);
    }
  };

  const markAttendance = async (present: boolean) => {
    try {
      const attendanceData = await AsyncStorage.getItem('attendance');
      const attendance = attendanceData ? JSON.parse(attendanceData) : {};
      
      attendance[today] = present;
      await AsyncStorage.setItem('attendance', JSON.stringify(attendance));
      
      setIsPresent(present);
      calculateWeekStreak();
      
      // Animate the check
      Animated.sequence([
        Animated.timing(checkAnimation, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(checkAnimation, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();

    } catch (error) {
      Alert.alert('Error', 'Failed to save attendance');
    }
  };

  const getStatusColor = () => {
    if (isPresent === true) return '#10B981';
    if (isPresent === false) return '#EF4444';
    return '#6B7280';
  };

  const getStatusText = () => {
    if (isPresent === true) return 'Present';
    if (isPresent === false) return 'Absent';
    return 'Not marked';
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (!fontsLoaded) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Daily Attendance</Text>
        <View style={styles.timeContainer}>
          <Clock size={16} color="#6B7280" />
          <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
        </View>
      </View>

      {/* Date Card */}
      <View style={styles.dateCard}>
        <Calendar size={24} color="#3B82F6" />
        <Text style={styles.dateText}>{formatDate(new Date())}</Text>
      </View>

      {/* Status Card */}
      <View style={[styles.statusCard, { borderLeftColor: getStatusColor() }]}>
        <View style={styles.statusHeader}>
          <Text style={styles.statusLabel}>Today's Status</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor() }]}>
            <Text style={styles.statusBadgeText}>{getStatusText()}</Text>
          </View>
        </View>
        
        {isPresent !== null && (
          <Text style={styles.statusNote}>
            Marked at {new Date().toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </Text>
        )}
      </View>

      {/* Streak Card */}
      <View style={styles.streakCard}>
        <TrendingUp size={24} color="#F59E0B" />
        <View style={styles.streakInfo}>
          <Text style={styles.streakNumber}>{weekStreak}</Text>
          <Text style={styles.streakLabel}>Day Streak</Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionContainer}>
        <TouchableOpacity
          style={[styles.actionButton, styles.presentButton]}
          onPress={() => markAttendance(true)}
          activeOpacity={0.8}
        >
          <Animated.View
            style={[
              styles.checkContainer,
              {
                transform: [
                  {
                    scale: checkAnimation.interpolate({
                      inputRange: [0, 1],
                      outputRange: [1, 1.2],
                    }),
                  },
                ],
              },
            ]}
          >
            <Check size={24} color="#FFFFFF" />
          </Animated.View>
          <Text style={styles.buttonText}>Mark Present</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.absentButton]}
          onPress={() => markAttendance(false)}
          activeOpacity={0.8}
        >
          <View style={styles.crossContainer}>
            <Text style={styles.crossText}>×</Text>
          </View>
          <Text style={[styles.buttonText, { color: '#FFFFFF' }]}>Mark Absent</Text>
        </TouchableOpacity>
      </View>

      {/* Reset Button */}
      {isPresent !== null && (
        <TouchableOpacity
          style={styles.resetButton}
          onPress={() => setIsPresent(null)}
          activeOpacity={0.7}
        >
          <Text style={styles.resetButtonText}>Reset Today's Attendance</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
  },
  dateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    gap: 12,
  },
  dateText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: '#374151',
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusLabel: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: '#374151',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    color: '#FFFFFF',
  },
  statusNote: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
  },
  streakCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    marginBottom: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    gap: 16,
  },
  streakInfo: {
    alignItems: 'flex-start',
  },
  streakNumber: {
    fontSize: 32,
    fontFamily: 'Inter-Bold',
    color: '#F59E0B',
  },
  streakLabel: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
  },
  actionContainer: {
    gap: 16,
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    borderRadius: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  presentButton: {
    backgroundColor: '#10B981',
  },
  absentButton: {
    backgroundColor: '#EF4444',
  },
  checkContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crossText: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
  },
  buttonText: {
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
    color: '#FFFFFF',
  },
  resetButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  resetButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
  },
});