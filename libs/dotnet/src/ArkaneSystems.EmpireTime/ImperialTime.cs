namespace ArkaneSystems.EmpireTime;

/// <summary>
///   A time of day. It is checked when it is made, so one that exists is always a real time.
/// </summary>
/// <remarks>
///   Minutes rise towards the centre of an hour or watch, counting up, then fall away from it, counting down. Pulses and
///   moments always count up.
/// </remarks>
public sealed record ImperialTime
{
  private const int HoursPerDay     = 12;
  private const int MomentsPerHour  = ImperialConstants.MinutesPerHour  * ImperialConstants.MomentsPerMinute;
  private const int MomentsPerWatch = ImperialConstants.MinutesPerWatch * ImperialConstants.MomentsPerMinute;
  private const int MomentsPerDay   = ImperialTime.HoursPerDay          * ImperialTime.MomentsPerHour;

  /// <summary>
  ///   Make a time of day.
  /// </summary>
  /// <param name="name">The hour of the day or watch of the night.</param>
  /// <param name="isRising">Whether the minutes are rising towards the centre, or falling away from it.</param>
  /// <param name="minute">
  ///   The minute. In an hour, 0 to 35 rising or 36 to 1 falling. In a watch, 0 to 71 rising or 72 to 1 falling.
  /// </param>
  /// <param name="pulse">The pulse, 0 to 71.</param>
  /// <param name="moment">The moment, 0 to 11.</param>
  /// <exception cref="ArgumentOutOfRangeException">There is no such time.</exception>
  public ImperialTime (HourOrWatch name, bool isRising, int minute, int pulse = 0, int moment = 0)
  {
    Check.Range (value: (int)name, min: (int)HourOrWatch.Mistful, max: (int)HourOrWatch.Foredawn, paramName: nameof (name));

    int length = ImperialTime.MinutesIn (name);
    int centre = length / 2;

    Check.Range (value: minute, min: isRising ? 0 : 1, max: isRising ? centre - 1 : centre,        paramName: nameof (minute));
    Check.Range (value: pulse,  min: 0,                max: ImperialConstants.PulsesPerMinute - 1, paramName: nameof (pulse));
    Check.Range (value: moment, min: 0,                max: ImperialConstants.MomentsPerPulse - 1, paramName: nameof (moment));

    this.Name     = name;
    this.IsRising = isRising;
    this.Minute   = minute;
    this.Pulse    = pulse;
    this.Moment   = moment;

    int elapsedMinutes = isRising ? minute : length - minute;

    this.MomentsSinceDawn = ImperialTime.StartOf (name)                         +
                            elapsedMinutes * ImperialConstants.MomentsPerMinute +
                            pulse          * ImperialConstants.MomentsPerPulse  +
                            moment;
  }

  /// <summary>
  ///   Dawn, when the cycle begins and the date changes.
  /// </summary>
  public static ImperialTime Dawn { get; } = new (name: HourOrWatch.Mistful, isRising: true, minute: 0);

  /// <summary>
  ///   The hour of the day or watch of the night.
  /// </summary>
  public HourOrWatch Name { get; }

  /// <summary>
  ///   Whether the minutes are rising towards the centre of the hour or watch, or falling away from it.
  /// </summary>
  public bool IsRising { get; }

  /// <summary>
  ///   The minute. Rising minutes count up and falling minutes count down.
  /// </summary>
  public int Minute { get; }

  /// <summary>
  ///   The pulse, 0 to 71. It counts up, even in a falling minute.
  /// </summary>
  public int Pulse { get; }

  /// <summary>
  ///   The moment, 0 to 11. It counts up, even in a falling minute.
  /// </summary>
  public int Moment { get; }

  /// <summary>
  ///   Moments from dawn to this time.
  /// </summary>
  internal int MomentsSinceDawn { get; }

  /// <summary>
  ///   The time a number of moments after dawn, which must be less than a cycle.
  /// </summary>
  internal static ImperialTime FromMomentsSinceDawn (int moments)
  {
    bool isDay = moments < ImperialTime.MomentsPerDay;
    HourOrWatch name = isDay
                         ? (HourOrWatch)(moments / ImperialTime.MomentsPerHour)
                         : (HourOrWatch)(ImperialTime.HoursPerDay +
                                         (moments - ImperialTime.MomentsPerDay) / ImperialTime.MomentsPerWatch);

    int length = ImperialTime.MinutesIn (name);
    (int elapsedMinutes, int withinMinute) =
      Math.DivRem (left: moments - ImperialTime.StartOf (name), right: ImperialConstants.MomentsPerMinute);
    (int pulse, int moment) = Math.DivRem (left: withinMinute, right: ImperialConstants.MomentsPerPulse);
    bool isRising = elapsedMinutes < length / 2;

    return new ImperialTime (name: name,
                             isRising: isRising,
                             minute: isRising ? elapsedMinutes : length - elapsedMinutes,
                             pulse: pulse,
                             moment: moment);
  }

  private static bool IsWatch (HourOrWatch name) => name >= HourOrWatch.Wineglass;

  private static int MinutesIn (HourOrWatch name)
    => ImperialTime.IsWatch (name) ? ImperialConstants.MinutesPerWatch : ImperialConstants.MinutesPerHour;

  private static int StartOf (HourOrWatch name)
    => ImperialTime.IsWatch (name)
         ? ImperialTime.MomentsPerDay + (name - HourOrWatch.Wineglass) * ImperialTime.MomentsPerWatch
         : (int)name * ImperialTime.MomentsPerHour;
}
