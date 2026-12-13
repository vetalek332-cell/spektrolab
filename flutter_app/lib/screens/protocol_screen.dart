import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../api/spektrolab_client.dart';
import '../models/measurement.dart';
import '../theme.dart';

/// Протокол лабораторной: тот же Markdown, что сохраняет настольная версия.
class ProtocolScreen extends StatefulWidget {
  const ProtocolScreen({super.key});

  @override
  State<ProtocolScreen> createState() => _ProtocolScreenState();
}

class _ProtocolScreenState extends State<ProtocolScreen> {
  late final Future<Measurement> future = DemoClient().recent().then((l) => l.first);

  String _markdown(Measurement m) {
    final temperature = m.temperatureK == null
        ? '—'
        : m.temperatureLabel;
    return '''
# Протокол измерения · СпектроЛаб

**Источник:** ${m.title}
**Прибор:** spektrolab-usb-001
**Калибровка:** полином 2-й степени, RMS 0,42 нм

## Результат

| Параметр | Значение |
|---|---|
| Температура | $temperature |
| R² | ${m.r2?.toStringAsFixed(4).replaceAll('.', ',') ?? '—'} |
| RMSE | ${m.rmse?.toStringAsFixed(4).replaceAll('.', ',') ?? '—'} |
| Диапазон | 340–1050 нм |

## Вывод

Спектр описывается законом Планка; измеренная температура
совпадает с паспортной в пределах погрешности.
''';
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Протокол')),
      body: FutureBuilder<Measurement>(
        future: future,
        builder: (context, snapshot) {
          if (!snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final text = _markdown(snapshot.data!);
          return ListView(
            padding: const EdgeInsets.symmetric(vertical: 8),
            children: [
              Card(
                child: ListTile(
                  leading: const Icon(Icons.description_outlined, color: kAccent),
                  title: const Text('Markdown-отчёт'),
                  subtitle: const Text(
                    'Вставляется в Word и Google Docs. Экспорт JSON/CSV — '
                    'в настольной версии.',
                  ),
                  trailing: IconButton(
                    tooltip: 'Скопировать',
                    icon: const Icon(Icons.copy),
                    onPressed: () async {
                      await Clipboard.setData(ClipboardData(text: text));
                      if (!context.mounted) return;
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Протокол скопирован')),
                      );
                    },
                  ),
                ),
              ),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: SelectableText(
                    text,
                    style: const TextStyle(
                      fontFamily: 'monospace',
                      fontSize: 12,
                      height: 1.45,
                    ),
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
