import 'package:flutter/material.dart';

import '../api/spektrolab_client.dart';
import '../models/measurement.dart';
import '../theme.dart';
import '../widgets/spectrum_chart.dart';

class MeasureScreen extends StatefulWidget {
  const MeasureScreen({super.key, this.measurement});

  final Measurement? measurement;

  @override
  State<MeasureScreen> createState() => _MeasureScreenState();
}

class _MeasureScreenState extends State<MeasureScreen> {
  late Future<Measurement> future;

  @override
  void initState() {
    super.initState();
    future = widget.measurement != null
        ? Future<Measurement>.value(widget.measurement)
        : DemoClient().recent().then((list) => list.first);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Измерение')),
      body: FutureBuilder<Measurement>(
        future: future,
        builder: (context, snapshot) {
          if (!snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final m = snapshot.data!;
          return ListView(
            padding: const EdgeInsets.symmetric(vertical: 8),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        m.title,
                        style: Theme.of(context)
                            .textTheme
                            .titleMedium
                            ?.copyWith(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          _Metric(
                            label: 'Температура',
                            value: m.temperatureK == null
                                ? '—'
                                : m.temperatureLabel,
                          ),
                          const SizedBox(width: 12),
                          _Metric(
                            label: 'R²',
                            value: m.r2 == null
                                ? '—'
                                : m.r2!.toStringAsFixed(4).replaceAll('.', ','),
                          ),
                          const SizedBox(width: 12),
                          _Metric(
                            label: 'RMSE',
                            value: m.rmse == null
                                ? '—'
                                : m.rmse!.toStringAsFixed(4).replaceAll('.', ','),
                          ),
                        ],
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
                      const Text('Спектр', style: TextStyle(fontSize: 12, color: Colors.black54)),
                      const SizedBox(height: 8),
                      SpectrumChart(measurement: m),
                    ],
                  ),
                ),
              ),
              Card(
                child: ListTile(
                  leading: const Icon(Icons.info_outline, color: kAccent),
                  title: const Text('Каркас клиента'),
                  subtitle: const Text(
                    'Живой захват кадра, тёмновой и опорный кадры выполняются '
                    'в настольной версии. Здесь показывается готовое измерение.',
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

class _Metric extends StatelessWidget {
  const _Metric({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
        decoration: BoxDecoration(
          color: kSurface,
          borderRadius: BorderRadius.circular(8),
          border: Border.all(color: const Color(0xFFE1E5EE)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(fontSize: 11, color: Colors.black45)),
            const SizedBox(height: 4),
            Text(
              value,
              style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600),
            ),
          ],
        ),
      ),
    );
  }
}
