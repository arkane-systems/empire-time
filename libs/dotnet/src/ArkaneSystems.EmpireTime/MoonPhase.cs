namespace ArkaneSystems.EmpireTime;

/// <summary>
///   One of the eight phases of the moon, in order from the new moon.
/// </summary>
public enum MoonPhaseName
{
  /// <summary>The new moon.</summary>
  New,

  /// <summary>The waxing crescent.</summary>
  WaxingCrescent,

  /// <summary>The first quarter.</summary>
  FirstQuarter,

  /// <summary>The waxing gibbous moon.</summary>
  WaxingGibbous,

  /// <summary>The full moon.</summary>
  Full,

  /// <summary>The waning gibbous moon.</summary>
  WaningGibbous,

  /// <summary>The last quarter.</summary>
  LastQuarter,

  /// <summary>The waning crescent.</summary>
  WaningCrescent,
}

/// <summary>
///   Seléne's phase. This is a mean phase: the slight eccentricity of the orbit is ignored.
/// </summary>
public readonly record struct MoonPhase
{
  private const int PhasesPerLunation = 8;
  private const int MomentsPerPhase   = ImperialConstants.MomentsPerLunation / MoonPhase.PhasesPerLunation;

  private MoonPhase (int ageMoments) => this.AgeMoments = ageMoments;

  /// <summary>
  ///   Moments since the new moon.
  /// </summary>
  public int AgeMoments { get; }

  /// <summary>
  ///   How far through the lunation, from 0 at the new moon, through 0.5 at the full moon, to just under 1.
  /// </summary>
  public double Phase => (double)this.AgeMoments / ImperialConstants.MomentsPerLunation;

  /// <summary>
  ///   The fraction of the disc that is lit, from 0 to 1.
  /// </summary>
  public double Lit => (1 - Math.Cos (2 * Math.PI * this.Phase)) / 2;

  /// <summary>
  ///   The name of the phase. Each takes an equal part of the lunation, centred on its phase.
  /// </summary>
  public MoonPhaseName Name
    => (MoonPhaseName)((this.AgeMoments + MoonPhase.MomentsPerPhase / 2) / MoonPhase.MomentsPerPhase % MoonPhase.PhasesPerLunation);

  internal static MoonPhase FromMoments (long moments)
  {
    long sinceNewMoon = moments - ImperialConstants.FullMoonReferenceMoments + ImperialConstants.MomentsPerLunation / 2;

    return new MoonPhase ((int)FloorMath.DivRem (dividend: sinceNewMoon, divisor: ImperialConstants.MomentsPerLunation).Remainder);
  }
}
