import 'package:flutter/material.dart';

/// Etyon Foundation Brand Color Palette
/// Financial Microfinance & Field Operations theme
class AppColors {
  AppColors._();

  // --- Primary Brand Colors (Corporate Deep Blue & Vibrant Trust Blue) ---
  static const Color primary = Color(0xFF1D4ED8); // Corporate Royal Blue
  static const Color primaryDark = Color(0xFF3B82F6); // Bright Blue for Dark Mode
  static const Color primaryLight = Color(0xFFEFF6FF); // 10% tint container
  static const Color primaryDarkSurface = Color(0xFF172554);

  // --- Financial & Collection Accents ---
  static const Color emerald = Color(0xFF10B981); // Successful collection / paid
  static const Color emeraldLight = Color(0xFFD1FAE5);
  static const Color teal = Color(0xFF0C8779);
  static const Color sky = Color(0xFF0EA5E9);
  static const Color indigo = Color(0xFF6366F1);
  static const Color amber = Color(0xFFF59E0B); // Pending / Warning
  static const Color amberLight = Color(0xFFFEF3C7);
  static const Color rose = Color(0xFFF43F5E); // Overdue / Missed
  static const Color roseLight = Color(0xFFFFE4E6);
  static const Color destructive = Color(0xFFEF4444);

  // --- Neutral Slate Scale ---
  static const Color slate50 = Color(0xFFF8FAFC);
  static const Color slate100 = Color(0xFFF1F5F9);
  static const Color slate200 = Color(0xFFE2E8F0);
  static const Color slate300 = Color(0xFFCBD5E1);
  static const Color slate400 = Color(0xFF94A3B8);
  static const Color slate500 = Color(0xFF64748B);
  static const Color slate600 = Color(0xFF475569);
  static const Color slate700 = Color(0xFF334155);
  static const Color slate800 = Color(0xFF1E293B);
  static const Color slate900 = Color(0xFF0F172A);
  static const Color slate950 = Color(0xFF020617);

  // --- Light Theme Tokens ---
  static const Color lightBackground = Color(0xFFF8FAFC);
  static const Color lightSurface = Color(0xFFFFFFFF);
  static const Color lightSurfaceSubtle = Color(0xFFF1F5F9);
  static const Color lightTextPrimary = Color(0xFF0F172A);
  static const Color lightTextSecondary = Color(0xFF475569);
  static const Color lightTextMuted = Color(0xFF64748B);
  static const Color lightBorder = Color(0xFFE2E8F0);
  static const Color lightDivider = Color(0xFFF1F5F9);

  // --- Dark Theme Tokens ---
  static const Color darkBackground = Color(0xFF0F172A);
  static const Color darkSurface = Color(0xFF1E293B);
  static const Color darkSurfaceSubtle = Color(0xFF334155);
  static const Color darkTextPrimary = Color(0xFFF8FAFC);
  static const Color darkTextSecondary = Color(0xFFCBD5E1);
  static const Color darkTextMuted = Color(0xFF94A3B8);
  static const Color darkBorder = Color(0xFF334155);
  static const Color darkDivider = Color(0xFF1E293B);
}
