/// Спектральная линия, найденная в измерении.
class SpectralLine {
  const SpectralLine({
    required this.wavelengthNm,
    required this.intensity,
    this.fwhmNm,
    this.element,
  });

  final double wavelengthNm;
  final double intensity;
  final double? fwhmNm;
  final String? element;

  factory SpectralLine.fromJson(Map<String, dynamic> json) {
    return SpectralLine(
      wavelengthNm: (json['wavelength_nm'] as num).toDouble(),
      intensity: (json['intensity'] as num?)?.toDouble() ?? 0,
      fwhmNm: (json['fwhm_nm'] as num?)?.toDouble(),
      element: json['element'] as String?,
    );
  }
}

/// Одно измерение: спектр, результат фита по Планку и найденные линии.
class Measurement {
  const Measurement({
    required this.title,
    required this.wavelengths,
    required this.intensities,
    this.temperatureK,
    this.temperatureErrK,
    this.r2,
    this.rmse,
    this.lines = const [],
    this.createdAt,
  });

  final String title;
  final List<double> wavelengths;
  final List<double> intensities;
  final double? temperatureK;
  final double? temperatureErrK;
  final double? r2;
  final double? rmse;
  final List<SpectralLine> lines;
  final DateTime? createdAt;

  /// Разбирает JSON формата `spektrolab.measurement`.
  factory Measurement.fromJson(Map<String, dynamic> json) {
    final fit = (json['fit'] as Map<String, dynamic>?) ?? const {};
    final rawLines = (json['lines'] as List<dynamic>?) ?? const [];
    return Measurement(
      title: json['title'] as String? ?? 'Измерение',
      wavelengths: ((json['wavelengths'] as List<dynamic>?) ?? const [])
          .map((e) => (e as num).toDouble())
          .toList(growable: false),
      intensities: ((json['intensities'] as List<dynamic>?) ?? const [])
          .map((e) => (e as num).toDouble())
          .toList(growable: false),
      temperatureK: (fit['temperature_k'] as num?)?.toDouble(),
      temperatureErrK: (fit['temperature_err_k'] as num?)?.toDouble(),
      r2: (fit['r2'] as num?)?.toDouble(),
      rmse: (fit['rmse'] as num?)?.toDouble(),
      lines: rawLines
          .map((e) => SpectralLine.fromJson(e as Map<String, dynamic>))
          .toList(growable: false),
      createdAt: DateTime.tryParse(json['created_at'] as String? ?? ''),
    );
  }

  String get temperatureLabel {
    if (temperatureK == null) return 'без фита';
    final t = temperatureK!.toStringAsFixed(1).replaceAll('.', ',');
    final dt = temperatureErrK == null
        ? ''
        : ' ± ${temperatureErrK!.toStringAsFixed(1).replaceAll('.', ',')}';
    return '$t$dt К';
  }
}
