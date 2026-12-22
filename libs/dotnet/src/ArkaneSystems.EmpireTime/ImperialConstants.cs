namespace ArkaneSystems.EmpireTime;

/// <summary>
///   The fixed values of Imperial timekeeping.
/// </summary>
public static class ImperialConstants
{
  /// <summary>
  ///   Moments in a pulse.
  /// </summary>
  public const int MomentsPerPulse = 12;

  /// <summary>
  ///   Pulses in a minute.
  /// </summary>
  public const int PulsesPerMinute = 72;

  /// <summary>
  ///   Minutes in an hour, the unit of the day.
  /// </summary>
  public const int MinutesPerHour = 72;

  /// <summary>
  ///   Minutes in a watch, the unit of the night.
  /// </summary>
  public const int MinutesPerWatch = 144;

  /// <summary>
  ///   Moments in a minute.
  /// </summary>
  public const int MomentsPerMinute = ImperialConstants.MomentsPerPulse * ImperialConstants.PulsesPerMinute;

  /// <summary>
  ///   Moments in a cycle: one day and one night, 26 Earth hours.
  /// </summary>
  public const int MomentsPerCycle = 1_492_992;

  /// <summary>
  ///   Milliseconds in a cycle.
  /// </summary>
  public const int MillisecondsPerCycle = 93_600_000;

  /// <summary>
  ///   The Harmonious Epoch, dawn on Yearsdawn Day of Year Zero, in Unix milliseconds.
  /// </summary>
  public const long EpochUnixMilliseconds = -252_815_036_127_000;
}
