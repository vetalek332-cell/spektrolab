import 'package:flutter/material.dart';

import '../theme.dart';

/// Экран калибровки: таблица «пиксель → длина волны» и контроль RMS.
class CalibrationScreen extends StatelessWidget {
  const CalibrationScreen({super.key});

  static const List<List<String>> _rows = <List<String>>[
    ['120', '435,83', '−0,12'],
    ['490', '546,07', '−0,08'],
    ['780', '611,60', '+0,21'],
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Калибровка')),
      body: ListView(
        padding: const EdgeInsets.symmetric(vertical: 8),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _Badge(label: 'RMS', value: '0,42 нм', ok: true),
                      const SizedBox(width: 12),
                      _Badge(label: 'Макс. ошибка', value: '0,90 нм', ok: true),
                      const SizedBox(width: 12),
                      _Badge(label: 'Степень', value: '2', ok: true),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'λ(p) = 340,00 + 0,68·p + 0,00012·p²',
                    style: TextStyle(fontFamily: 'monospace', fontSize: 13),
                  ),
                ],
              ),
            ),
          ),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Эталонные линии, ртутная лампа',
                    style: TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 8),
                  Table(
                    columnWidths: const {
                      0: FlexColumnWidth(1),
                      1: FlexColumnWidth(1.3),
                      2: FlexColumnWidth(1),
                    },
                    children: [
                      const TableRow(
                        decoration: BoxDecoration(color: Color(0xFFDCE6F1)),
                        children: [
                          _Cell('Пиксель', header: true),
                          _Cell('λ, нм', header: true),
                          _Cell('Остаток', header: true),
                        ],
                      ),
                      for (final row in _rows)
                        TableRow(
                          children: [
                            _Cell(row[0]),
                            _Cell(row[1]),
                            _Cell(row[2]),
                          ],
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          Card(
            child: ListTile(
              leading: const Icon(Icons.tips_and_updates_outlined, color: kAccent),
              title: const Text('Порядок калибровки'),
              subtitle: const Text(
                '1. Снять спектр ртутной лампы. 2. Отметить 3–5 линий. '
                '3. Рассчитать полином. 4. Сохранить калибровку в JSON.',
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Badge extends StatelessWidget {
  const _Badge({required this.label, required this.value, required this.ok});

  final String label;
  final String value;
  final bool ok;

  @override
  Widget build(BuildContext context) {
    final color = ok ? const Color(0xFF1E7B4F) : const Color(0xFFB3261E);
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(10),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 11, color: Colors.black45)),
            const SizedBox(height: 4),
            Text(
              value,
              style: TextStyle(fontWeight: FontWeight.w600, color: color),
            ),
          ],
        ),
      ),
    );
  }
}

class _Cell extends StatelessWidget {
  const _Cell(this.text, {this.header = false});

  final String text;
  final bool header;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
      child: Text(
        text,
        style: TextStyle(
          fontWeight: header ? FontWeight.w600 : FontWeight.w400,
          fontSize: 13,
        ),
      ),
    );
  }
}
