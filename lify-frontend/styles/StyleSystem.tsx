import { StyleSheet } from 'react-native';

// Enhanced color palette based on existing green
export const COLORS = {
  primary: '#3D8E33',      // Main green
  primaryDark: '#2E7D32',  // Darker green for contrasts
  primaryLight: '#C8E6C9', // Light green for backgrounds
  accent: '#FF5722',       // Orange accent for CTA elements
  background: '#FFFFFF',   // White background
  surfaceLight: '#F5F8F5', // Light background for cards
  text: {
    primary: '#212121',    // Near-black for main text
    secondary: '#757575',  // Medium gray for secondary text
    tertiary: '#9E9E9E',   // Light gray for subtle text
    onPrimary: '#FFFFFF',  // White text on primary color
  },
  border: '#E0E0E0',       // Light gray for borders
  success: '#4CAF50',      // Success green
  error: '#F44336',        // Error red
  warning: '#FFC107',      // Warning yellow
  info: '#2196F3',         // Info blue
  overlay: 'rgba(0,0,0,0.5)' // Modal overlay
};

// Typography scale
export const TYPOGRAPHY = StyleSheet.create({
  h1: {
    fontSize: 28,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: 16,
  },
  h2: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: 14,
  },
  h3: {
    fontSize: 20,
    fontWeight: 'bold',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  body1: {
    fontSize: 16,
    color: COLORS.text.primary,
    lineHeight: 24,
  },
  body2: {
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    color: COLORS.text.tertiary,
  },
  button: {
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  }
});

// Spacing system
export const SPACING = {
  xs: 4,
  s: 8,
  m: 16,
  l: 24,
  xl: 32,
  xxl: 48
};

// Shared component styles
export const COMPONENTS = StyleSheet.create({
  // Card component with subtle elevation
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: SPACING.m,
    marginBottom: SPACING.m,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  
  // Primary button
  primaryButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.l,
    borderRadius: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  
  // Secondary button
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.l,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
  },
  
  // Danger button
  dangerButton: {
    backgroundColor: COLORS.error,
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.l,
    borderRadius: 12,
    alignItems: 'center',
  },
  
  // Input field
  input: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: SPACING.m,
    backgroundColor: COLORS.surfaceLight,
    fontSize: 16,
    color: COLORS.text.primary,
    marginVertical: SPACING.s,
  },
  
  // Container with standard padding
  container: {
    flex: 1,
    padding: SPACING.l,
    backgroundColor: COLORS.background,
  },
  
  // Touchable icon
  iconButton: {
    padding: SPACING.s,
    borderRadius: 8,
  },
  
  // Section header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.m,
  }
});
