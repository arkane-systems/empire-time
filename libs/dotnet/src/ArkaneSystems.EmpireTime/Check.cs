namespace ArkaneSystems.EmpireTime;

/// <summary>
///   Checks on arguments.
/// </summary>
internal static class Check
{
  /// <summary>
  ///   Throw unless a value is within a range, both ends included.
  /// </summary>
  internal static void Range (int value, int min, int max, [InvokerParameterName] string paramName)
  {
    if ((value < min) || (value > max))
    {
      throw new ArgumentOutOfRangeException (paramName: paramName,
                                             actualValue: value,
                                             message: $"This must be from {min} to {max}.");
    }
  }
}
