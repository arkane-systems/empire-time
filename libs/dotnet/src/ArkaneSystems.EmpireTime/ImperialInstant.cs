using System.Numerics;

namespace ArkaneSystems.EmpireTime;

/// <summary>
///   An instant in Imperial time: a count of whole moments since the Harmonious Epoch.
/// </summary>
/// <remarks>
///   A moment is 325/5184 of a second, about 62.7 ms. Converting from Earth time drops any fraction of a moment, so
///   converting there and back can give an Earth time up to a moment earlier.
/// </remarks>
public readonly record struct ImperialInstant
  : IComparable<ImperialInstant>, IComparable, IComparisonOperators<ImperialInstant, ImperialInstant, bool>
{
  // The furthest that JavaScript counts exactly, so that every library covers the same instants.
  private const long MaxMoments = (1L << 53) - 1;

  private const long TicksPerCycle = ImperialConstants.MillisecondsPerCycle * TimeSpan.TicksPerMillisecond;

  // Moments to milliseconds is 648 : 40,625, and moments to ticks is 5184 : 3,250,000,000 (325 seconds).
  private const long RatioMomentsToMilliseconds = 648;
  private const long RatioMilliseconds          = 40_625;
  private const long RatioMomentsToTicks        = 5184;
  private const long RatioTicks                 = 325 * TimeSpan.TicksPerSecond;

  private ImperialInstant (long moments) => this.Moments = moments;

  /// <summary>
  ///   The earliest instant, about 18 million years before the epoch.
  /// </summary>
  public static ImperialInstant MinValue { get; } = new (-ImperialInstant.MaxMoments);

  /// <summary>
  ///   The latest instant, about 18 million years after the epoch.
  /// </summary>
  public static ImperialInstant MaxValue { get; } = new (ImperialInstant.MaxMoments);

  /// <summary>
  ///   The present instant, from the system clock.
  /// </summary>
  public static ImperialInstant Now => ImperialInstant.FromDateTimeOffset (DateTimeOffset.UtcNow);

  /// <summary>
  ///   Whole moments since the Harmonious Epoch; negative before it.
  /// </summary>
  public long Moments { get; }

  /// <summary>
  ///   Whole cycles from the epoch to the dawn that began this cycle.
  /// </summary>
  public long Cycle => this.Split ().Cycle;

  /// <summary>
  ///   The date.
  /// </summary>
  public ImperialDate Date => ImperialDate.FromCycle (this.Cycle);

  /// <summary>
  ///   The time of day.
  /// </summary>
  public ImperialTime Time => ImperialTime.FromMomentsSinceDawn (this.Split ().MomentsSinceDawn);

  /// <summary>
  ///   The instant a number of whole moments after the epoch.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">It is beyond the range of an instant.</exception>
  public static ImperialInstant FromMoments (long moments)
    => ImperialInstant.Create (moments: moments, paramName: nameof (moments));

  /// <summary>
  ///   The instant that contains a time in Unix milliseconds.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">It is beyond the range of an instant.</exception>
  public static ImperialInstant FromUnixMilliseconds (long milliseconds)
  {
    // Far beyond the range either way, and it keeps the subtraction from overflowing.
    if (Math.Abs ((decimal)milliseconds) > long.MaxValue / 2)
    {
      throw ImperialInstant.OutOfRange (value: milliseconds, paramName: nameof (milliseconds));
    }

    (long cycle, long within) = FloorMath.DivRem (dividend: milliseconds - ImperialConstants.EpochUnixMilliseconds,
                                                  divisor: ImperialConstants.MillisecondsPerCycle);

    return ImperialInstant.Create (moments: (Int128)cycle * ImperialConstants.MomentsPerCycle +
                                            within * ImperialInstant.RatioMomentsToMilliseconds / ImperialInstant.RatioMilliseconds,
                                   paramName: nameof (milliseconds));
  }

  /// <summary>
  ///   The instant that contains a time.
  /// </summary>
  public static ImperialInstant FromDateTimeOffset (DateTimeOffset value)
  {
    long unixTicks = value.UtcTicks - DateTimeOffset.UnixEpoch.Ticks;
    (long cycle, long within) =
      FloorMath.DivRem (dividend: unixTicks - ImperialConstants.EpochUnixMilliseconds * TimeSpan.TicksPerMillisecond,
                        divisor: ImperialInstant.TicksPerCycle);

    return new ImperialInstant (cycle                                        * ImperialConstants.MomentsPerCycle +
                                within * ImperialInstant.RatioMomentsToTicks / ImperialInstant.RatioTicks);
  }

  /// <summary>
  ///   The instant with a date and time of day.
  /// </summary>
  /// <param name="date">The date.</param>
  /// <param name="time">The time of day, or <see langword="null" /> for dawn, when the cycle begins.</param>
  /// <exception cref="ArgumentOutOfRangeException">It is beyond the range of an instant.</exception>
  public static ImperialInstant FromDate (ImperialDate date, ImperialTime? time = null)
  {
    ArgumentNullException.ThrowIfNull (date);

    return ImperialInstant.Create (moments: (Int128)date.Cycle * ImperialConstants.MomentsPerCycle +
                                            (time ?? ImperialTime.Dawn).MomentsSinceDawn,
                                   paramName: nameof (date));
  }

  /// <summary>
  ///   The first whole Unix millisecond within this instant. Converting it back gives the same instant.
  /// </summary>
  public long ToUnixMilliseconds ()
  {
    (long cycle, int within) = this.Split ();

    return ImperialConstants.EpochUnixMilliseconds        +
           cycle * ImperialConstants.MillisecondsPerCycle +
           ImperialInstant.DivideRoundingUp (dividend: within * ImperialInstant.RatioMilliseconds,
                                             divisor: ImperialInstant.RatioMomentsToMilliseconds);
  }

  /// <summary>
  ///   The first tick within this instant, in UTC. Converting it back gives the same instant.
  /// </summary>
  /// <exception cref="InvalidOperationException">
  ///   The instant is outside the years 1 to 9999, which are all that <see cref="DateTimeOffset" /> can hold. That
  ///   leaves out the epoch, and most of Imperial history.
  /// </exception>
  public DateTimeOffset ToDateTimeOffset ()
  {
    (long cycle, int within) = this.Split ();

    Int128 ticks = (Int128)cycle * ImperialInstant.TicksPerCycle +
                   ImperialInstant.DivideRoundingUp (dividend: within * ImperialInstant.RatioTicks,
                                                     divisor: ImperialInstant.RatioMomentsToTicks) +
                   ImperialConstants.EpochUnixMilliseconds * TimeSpan.TicksPerMillisecond          +
                   DateTimeOffset.UnixEpoch.Ticks;

    return (ticks >= DateTimeOffset.MinValue.Ticks) && (ticks <= DateTimeOffset.MaxValue.Ticks)
             ? new DateTimeOffset (ticks: (long)ticks, offset: TimeSpan.Zero)
             : throw new
                 InvalidOperationException ("This instant is outside the years 1 to 9999, so DateTimeOffset cannot hold it.");
  }

  /// <summary>
  ///   The instant a number of whole cycles later, or earlier if negative, at the same time of day.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">It is beyond the range of an instant.</exception>
  public ImperialInstant AddCycles (long cycles)
    => ImperialInstant.Create (moments: this.Moments + (Int128)cycles * ImperialConstants.MomentsPerCycle,
                               paramName: nameof (cycles));

  /// <summary>
  ///   The instant a number of whole moments later, or earlier if negative.
  /// </summary>
  /// <exception cref="ArgumentOutOfRangeException">It is beyond the range of an instant.</exception>
  public ImperialInstant AddMoments (long moments)
    => ImperialInstant.Create (moments: (Int128)this.Moments + moments, paramName: nameof (moments));

  /// <summary>
  ///   Whole moments from another instant to this one; negative if this one is earlier.
  /// </summary>
  public long MomentsSince (ImperialInstant other) => this.Moments - other.Moments;

  private static ImperialInstant Create (Int128 moments, [InvokerParameterName] string paramName)
    => (moments >= -ImperialInstant.MaxMoments) && (moments <= ImperialInstant.MaxMoments)
         ? new ImperialInstant ((long)moments)
         : throw ImperialInstant.OutOfRange (value: moments, paramName: paramName);

  private static ArgumentOutOfRangeException OutOfRange (object value, [InvokerParameterName] string paramName)
    => new (paramName: paramName, actualValue: value, message: "This is beyond the range of an instant.");

  private static long DivideRoundingUp (long dividend, long divisor) => (dividend + divisor - 1) / divisor;

  private (long Cycle, int MomentsSinceDawn) Split ()
  {
    (long cycle, long within) = FloorMath.DivRem (dividend: this.Moments, divisor: ImperialConstants.MomentsPerCycle);

    return (cycle, (int)within);
  }

  /// <inheritdoc />
  public int CompareTo (object? obj)
    => obj switch
       {
         null => 1,
         ImperialInstant other => this.CompareTo (other),
         _ => throw new ArgumentException (message: $"This is not an {nameof (ImperialInstant)}.", paramName: nameof (obj)),
       };

  /// <inheritdoc />
  public int CompareTo (ImperialInstant other) => this.Moments.CompareTo (other.Moments);

  /// <inheritdoc />
  public static bool operator < (ImperialInstant left, ImperialInstant right) => left.Moments < right.Moments;

  /// <inheritdoc />
  public static bool operator > (ImperialInstant left, ImperialInstant right) => left.Moments > right.Moments;

  /// <inheritdoc />
  public static bool operator <= (ImperialInstant left, ImperialInstant right) => left.Moments <= right.Moments;

  /// <inheritdoc />
  public static bool operator >= (ImperialInstant left, ImperialInstant right) => left.Moments >= right.Moments;
}
