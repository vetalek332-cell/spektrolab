import 'dart:math' as math;

/// Физическое ядро повторяет формулы из `src/spektrolab/core/planck.py`,
/// чтобы график в клиенте совпадал с настольной версией.
const double planckH = 6.62607015e-34;
const double lightC = 299792458.0;
const double boltzmannK = 1.380649e-23;

/// Спектральная плотность энергетической яркости чёрного тела, Вт/(м²·ср·м).
double planck(double wavelengthNm, double temperatureK) {
  final l = wavelengthNm * 1e-9;
  final exponent = (planckH * lightC) / (l * boltzmannK * temperatureK);
  final denominator = math.pow(l, 5) * (math.exp(exponent) - 1);
  return (2 * planckH * lightC * lightC) / denominator;
}

/// Длина волны максимума по закону Вина, нм.
double wienPeakNm(double temperatureK) => 2.897771955e-3 / temperatureK * 1e9;

/// Удельная мощность по закону Стефана — Больцмана, Вт/м².
double stefanBoltzmann(double temperatureK) =>
    5.670374419e-8 * math.pow(temperatureK, 4);
