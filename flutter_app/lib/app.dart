import 'package:flutter/material.dart';

import 'screens/home_screen.dart';
import 'theme.dart';

/// Каркас клиента-компаньона: показывает измерения, линии и протоколы,
/// которые подготовило настольное приложение или CLI.
class SpektroLabApp extends StatelessWidget {
  const SpektroLabApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'СпектроЛаб',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      home: const HomeScreen(),
    );
  }
}
