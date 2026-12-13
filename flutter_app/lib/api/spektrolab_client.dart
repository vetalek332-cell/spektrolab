import 'models/measurement.dart';
import 'physics/planck.dart';

/// Контракт источника данных. В каркасе используется демо-источник,
/// позже сюда встанет HTTP/WebSocket-клиент к настольному приложению.
abstract class SpectroLabClient {
  Future<List<Measurement>> recent();
  Future<Measurement> byId(String id);
}

class DemoClient implements SpectroLabClient {
  DemoClient({this.temperatureK = 3000});

  final double temperatureK;

  @override
  Future<List<Measurement>> recent() async {
    return <Measurement>[
      _blackBody(),
      _mercury(),
    ];
  }

  @override
  Future<Measurement> byId(String id) async {
    final all = await recent();
    return all.firstWhere((m) => m.title == id, orElse: () => all.first);
  }

  Measurement _blackBody() {
    const count = 120;
    final wavelengths = <double>[];
    final intensities = <double>[];
    for (var i = 0; i < count; i++) {
      final lambda = 340 + (1050 - 340) * i / (count - 1);
      wavelengths.add(lambda);
      intensities.add(planck(lambda, temperatureK));
    }
    final peak = intensities.reduce((a, b) => a > b ? a : b);
    return Measurement(
      title: 'Лампа накаливания, 3000 К',
      wavelengths: wavelengths,
      intensities: intensities.map((v) => v / peak).toList(),
      temperatureK: temperatureK,
      temperatureErrK: 1.4,
      r2: 0.9999,
      rmse: 0.0031,
      createdAt: DateTime(2026, 12, 9, 18, 40),
    );
  }

  Measurement _mercury() {
    const peaks = <double, double>{
      404.66: 0.35,
      435.83: 0.62,
      546.07: 1.0,
      576.96: 0.45,
      579.07: 0.40,
      611.60: 0.30,
    };
    const count = 140;
    final wavelengths = <double>[];
    final intensities = <double>[];
    for (var i = 0; i < count; i++) {
      final lambda = 340 + (1050 - 340) * i / (count - 1);
      var value = 0.03;
      peaks.forEach((center, height) {
        final d = (lambda - center) / 1.8;
        value += height * (1 / (1 + d * d));
      });
      wavelengths.add(lambda);
      intensities.add(value);
    }
    return Measurement(
      title: 'Ртутная лампа',
      wavelengths: wavelengths,
      intensities: intensities,
      temperatureK: null,
      lines: const <SpectralLine>[
        SpectralLine(wavelengthNm: 404.66, intensity: 0.35, fwhmNm: 2.1, element: 'Hg'),
        SpectralLine(wavelengthNm: 435.83, intensity: 0.62, fwhmNm: 2.2, element: 'Hg'),
        SpectralLine(wavelengthNm: 546.07, intensity: 1.00, fwhmNm: 1.8, element: 'Hg'),
        SpectralLine(wavelengthNm: 576.96, intensity: 0.45, fwhmNm: 1.9, element: 'Hg'),
        SpectralLine(wavelengthNm: 611.60, intensity: 0.30, fwhmNm: 2.0, element: 'Hg'),
      ],
      createdAt: DateTime(2026, 12, 9, 18, 52),
    );
  }
}
