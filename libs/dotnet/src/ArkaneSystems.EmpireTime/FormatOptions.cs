namespace ArkaneSystems.EmpireTime;

/// <summary>
///   How to mark rising and falling minutes.
/// </summary>
public enum ArrowStyle
{
  /// <summary><c>←</c> for rising and <c>→</c> for falling.</summary>
  Unicode,

  /// <summary><c>+</c> for rising and <c>-</c> for falling.</summary>
  Ascii,
}

/// <summary>
///   How to write ten and eleven moments.
/// </summary>
public enum MomentDigitStyle
{
  /// <summary><c>A</c> and <c>B</c>.</summary>
  Letters,

  /// <summary>The turned digits, <c>↊</c> and <c>↋</c>.</summary>
  Turned,
}

/// <summary>
///   The smallest unit to write. Smaller units are cut off, never rounded.
/// </summary>
public enum TimePrecision
{
  /// <summary>Everything, down to the moment.</summary>
  Moment,

  /// <summary>Minutes and pulses.</summary>
  Pulse,

  /// <summary>Minutes only.</summary>
  Minute,
}

/// <summary>
///   Which symbols to write. The two choices are independent, and parsers accept them all whatever is chosen.
/// </summary>
public record SymbolOptions
{
  /// <summary>
  ///   How to mark rising and falling minutes.
  /// </summary>
  public ArrowStyle Arrows { get; init; }

  /// <summary>
  ///   How to write ten and eleven moments.
  /// </summary>
  public MomentDigitStyle MomentDigits { get; init; }
}

/// <summary>
///   How to write a time of day in the long form.
/// </summary>
public record TimeFormatOptions : SymbolOptions
{
  /// <summary>
  ///   The smallest unit to write.
  /// </summary>
  public TimePrecision Precision { get; init; }
}

/// <summary>
///   How to write an instant in the long form.
/// </summary>
public record LongFormatOptions : TimeFormatOptions
{
  /// <summary>
  ///   Whether to write the weekday after the date. Calibration Day has none, so there it is always left out.
  /// </summary>
  public bool Weekday { get; init; }
}

/// <summary>
///   How to write an instant in weavetime.
/// </summary>
public record WeavetimeFormatOptions
{
  /// <summary>
  ///   Whether to pad the first group to four digits, so that text sorts in order of time after the epoch.
  /// </summary>
  public bool Padded { get; init; }
}
