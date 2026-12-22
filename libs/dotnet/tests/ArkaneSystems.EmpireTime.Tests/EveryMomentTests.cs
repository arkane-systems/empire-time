namespace ArkaneSystems.EmpireTime.Tests;

public class EveryMomentTests
{
  [Fact]
  public void EveryMomentOfACycleSurvivesConversionAndBack ()
  {
    ImperialInstant dawn = ImperialInstant.FromDate (ImperialDate.FromDayOfYear (year: 8161, dayOfYear: 164));

    for (var moments = 0; moments < ImperialConstants.MomentsPerCycle; moments++)
    {
      ImperialInstant instant      = dawn.AddMoments (moments);
      long            milliseconds = instant.ToUnixMilliseconds ();
      var             time         = instant.ToDateTimeOffset ();

      bool survives = (ImperialInstant.FromUnixMilliseconds (milliseconds)            == instant) &&
                      (ImperialInstant.FromUnixMilliseconds (milliseconds - 1)        != instant) &&
                      (ImperialInstant.FromDateTimeOffset (time)                      == instant) &&
                      (ImperialInstant.FromDateTimeOffset (time.AddTicks (-1))        != instant) &&
                      (ImperialInstant.FromDate (date: dawn.Date, time: instant.Time) == instant);

      if (!survives)
      {
        Assert.Fail ($"Moment {moments} does not survive.");
      }
    }
  }
}
