import 'package:flutter/material.dart';

import '../models/measurement.dart';
import '../theme.dart';

/// Простой график спектра: ось длин волн 340–1050 нм, нормированная
/// интенсивность, подписи границ.
class SpectrumChart extends StatelessWidget {
  const SpectrumChart({super.key, required this.measurement, this.height = 200});

  final Measurement measurement;
  final double height;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: height,
      width: double.infinity,
      child: CustomPaint(
        painter: _SpectrumPainter(
          wavelengths: measurement.wavelengths,
          intensities: measurement.intensities,
        ),
      ),
    );
  }
}

class _SpectrumPainter extends CustomPainter {
  _SpectrumPainter({required this.wavelengths, required this.intensities});

  final List<double> wavelengths;
  final List<double> intensities;

  @override
  void paint(Canvas canvas, Size size) {
    const padding = 28.0;
    final plot = Rect.fromLTRB(
      padding,
      8,
      size.width - padding,
      size.height - padding,
    );

    final grid = Paint()
      ..color = const Color(0xFFE1E5EE)
      ..strokeWidth = 1;
    for (var i = 0; i <= 4; i++) {
      final y = plot.top + plot.height * i / 4;
      canvas.drawLine(Offset(plot.left, y), Offset(plot.right, y), grid);
    }

    if (wavelengths.length < 2 || intensities.length < 2) {
      _label(canvas, 'нет данных', plot.center, 13);
      return;
    }

    final minWl = wavelengths.first;
    final maxWl = wavelengths.last;
    final maxI = intensities.reduce((a, b) => a > b ? a : b);
    final span = (maxWl - minWl).abs() < 1e-9 ? 1.0 : (maxWl - minWl);
    final scale = maxI <= 0 ? 1.0 : maxI;

    final path = Path();
    for (var i = 0; i < wavelengths.length; i++) {
      final x = plot.left + (wavelengths[i] - minWl) / span * plot.width;
      final y = plot.bottom - (intensities[i] / scale) * plot.height;
      if (i == 0) {
        path.moveTo(x, y);
      } else {
        path.lineTo(x, y);
      }
    }

    final fill = Path.from(path)
      ..lineTo(plot.right, plot.bottom)
      ..lineTo(plot.left, plot.bottom)
      ..close();
    canvas.drawPath(
      fill,
      Paint()..color = kAccent.withValues(alpha: 0.12),
    );
    canvas.drawPath(
      path,
      Paint()
        ..color = kBrand
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );

    canvas.drawLine(
      Offset(plot.left, plot.bottom),
      Offset(plot.right, plot.bottom),
      Paint()
        ..color = Colors.black26
        ..strokeWidth = 1,
    );

    _label(canvas, '${minWl.round()} нм', Offset(plot.left, plot.bottom + 8), 11);
    _label(
      canvas,
      '${maxWl.round()} нм',
      Offset(plot.right - 40, plot.bottom + 8),
      11,
    );
  }

  void _label(Canvas canvas, String text, Offset offset, double fontSize) {
    final painter = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(fontSize: fontSize, color: Colors.black54),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    painter.paint(canvas, offset);
  }

  @override
  bool shouldRepaint(covariant _SpectrumPainter oldDelegate) =>
      oldDelegate.wavelengths != wavelengths ||
      oldDelegate.intensities != intensities;
}
