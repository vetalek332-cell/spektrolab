import 'package:flutter/material.dart';

import '../api/spektrolab_client.dart';
import '../models/measurement.dart';
import '../theme.dart';

class LinesScreen extends StatefulWidget {
  const LinesScreen({super.key});

  @override
  State<LinesScreen> createState() => _LinesScreenState();
}

class _LinesScreenState extends State<LinesScreen> {
  late final Future<List<SpectralLine>> future =
      DemoClient().recent().then((list) => list.last.lines);

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Линии')),
      body: FutureBuilder<List<SpectralLine>>(
        future: future,
        builder: (context, snapshot) {
          if (!snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final lines = snapshot.data!;
          return ListView(
            padding: const EdgeInsets.symmetric(vertical: 8),
            children: [
              Card(
                child: ListTile(
                  leading: const Icon(Icons.verified_outlined, color: Color(0xFF1E7B4F)),
                  title: Text('Распознано: ${lines.length} линий Hg'),
                  subtitle: const Text(
                    'Допуск 2 нм. Ошибка — разница «измерено минус таблица».',
                  ),
                ),
              ),
              for (final line in lines)
                Card(
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: kBrand.withValues(alpha: 0.10),
                      child: Text(
                        line.element ?? '?',
                        style: const TextStyle(color: kBrand, fontWeight: FontWeight.w600),
                      ),
                    ),
                    title: Text(
                      '${line.wavelengthNm.toStringAsFixed(2).replaceAll('.', ',')} нм',
                    ),
                    subtitle: Text(
                      'FWHM ${line.fwhmNm?.toStringAsFixed(1).replaceAll('.', ',') ?? '—'} нм · '
                      'интенсивность ${(line.intensity * 100).round()} %',
                    ),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}
