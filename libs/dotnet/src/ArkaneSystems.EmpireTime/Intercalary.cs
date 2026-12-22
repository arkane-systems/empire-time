namespace ArkaneSystems.EmpireTime;

/// <summary>
///   A cycle that belongs to no month, in the order that they fall.
/// </summary>
public enum Intercalary
{
  /// <summary>Yearsdawn Day, the first day of the year.</summary>
  YearsdawnDay,

  /// <summary>1st Sparking.</summary>
  FirstSparking,

  /// <summary>2nd Sparking.</summary>
  SecondSparking,

  /// <summary>1st Periast, the day before Midyear's Day.</summary>
  FirstPeriast,

  /// <summary>Midyear's Day.</summary>
  MidyearsDay,

  /// <summary>Calibration Day, which comes only in leap years and has no weekday.</summary>
  CalibrationDay,

  /// <summary>2nd Periast.</summary>
  SecondPeriast,

  /// <summary>2nd Embers. The Embers count down, so it comes before 1st Embers.</summary>
  SecondEmbers,

  /// <summary>1st Embers, the day before Yearsend Day.</summary>
  FirstEmbers,

  /// <summary>Yearsend Day, the last day of the year.</summary>
  YearsendDay,
}
