import 'package:flutter/material.dart';

import '../api/spektrolab_client.dart';
import '../models/measurement.dart';
import '../theme.dart';
import 'calibration_screen.dart';
import 'lines_screen.dart';
import 'measure_screen.dart';
import 'protocol_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final SpectroLabClient client = DemoClient();
  late Future<List<Measurement>> measurements;

  @override
  void initState() {
    super.initState();
    measurements = client.recent();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('СпектроЛаб'),
        actions: [
          IconButton(
            tooltip: 'Обновить',
            onPressed: () => setState(() => measurements = client.recent()),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.only(bottom: 24),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Каркас клиента-компаньона',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: kBrand,
                          fontWeight: FontWeight.w600,
                        ),
                  ),
                  const SizedBox(height: 6),
                  const Text(
                    'Показывает измерения, линии и протоколы, подготовленные '
                    'настольным приложением или CLI. Демо-данные включены: '
                    'прибор и камера не нужны.',
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
            child: Text(
              'Недавние измерения',
              style: Theme.of(context)
                  .textTheme
                  .titleSmall
                  ?.copyWith(color: Colors.black54),
            ),
          ),
          FutureBuilder<List<Measurement>>(
            future: measurements,
            builder: (context, snapshot) {
              if (!snapshot.hasData) {
                return const Padding(
                  padding: EdgeInsets.all(16),
                  child: LinearProgressIndicator(),
                );
              }
              return Column(
                children: [
                  for (final item in snapshot.data!)
                    Card(
                      child: ListTile(
                        leading: const Icon(Icons.graphic_eq, color: kAccent),
                        title: Text(item.title),
                        subtitle: Text(
                          item.temperatureK == null
                              ? 'Линии: ${item.lines.length}'
                              : 'T = ${item.temperatureLabel} · R² ${item.r2}',
                        ),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => MeasureScreen(measurement: item),
                          ),
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
            child: Text(
              'Инструменты',
              style: Theme.of(context)
                  .textTheme
                  .titleSmall
                  ?.copyWith(color: Colors.black54),
            ),
          ),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.science_outlined),
                  title: const Text('Измерение'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const MeasureScreen()),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.straighten),
                  title: const Text('Калибровка'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const CalibrationScreen()),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.linear_scale),
                  title: const Text('Линии'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const LinesScreen()),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.description_outlined),
                  title: const Text('Протокол'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const ProtocolScreen()),
                  ),
                ),
              ],
            ),
          ),
          const Padding(
            padding: EdgeInsets.fromLTRB(16, 16, 16, 0),
            child: Text(
              'spektrolab 0.3 · github.com/vetalek332-cell/spektrolab',
              style: TextStyle(fontSize: 12, color: Colors.black45),
            ),
          ),
        ],
      ),
    );
  }
}
