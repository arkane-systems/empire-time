namespace ArkaneSystems.EmpireTime.Tests;

public class MoonAndUndersideTests
{
  [Fact]
  public void PhasesChangeHalfWayBetweenTheirCentres ()
  {
    const int  Eighth  = ImperialConstants.MomentsPerLunation / 8;
    const long NewMoon = ImperialConstants.FullMoonReferenceMoments - ImperialConstants.MomentsPerLunation / 2;

    foreach (MoonPhaseName name in Enum.GetValues<MoonPhaseName> ())
    {
      ImperialInstant start = ImperialInstant.FromMoments (NewMoon + (long)name * Eighth - Eighth / 2);

      Assert.Equal (expected: name, actual: start.ToMoonPhase ().Name);
      Assert.Equal (expected: name, actual: start.AddMoments (Eighth - 1).ToMoonPhase ().Name);
      Assert.NotEqual (expected: name, actual: start.AddMoments (-1).ToMoonPhase ().Name);
    }
  }

  [Fact]
  public void TheMoonIsFullAndNewWhenItShouldBe ()
  {
    ImperialInstant full = ImperialInstant.FromMoments (ImperialConstants.FullMoonReferenceMoments);

    Assert.Equal (expected: 0.5, actual: full.ToMoonPhase ().Phase);
    Assert.Equal (expected: 1.0, actual: full.ToMoonPhase ().Lit);
    Assert.Equal (expected: 0.0, actual: full.AddMoments (ImperialConstants.MomentsPerLunation / 2).ToMoonPhase ().Lit);
    Assert.InRange (actual: ImperialInstant.MinValue.ToMoonPhase ().AgeMoments,
                    low: 0,
                    high: ImperialConstants.MomentsPerLunation - 1);
  }

  [Fact]
  public void UndersideIsHalfACycleAwayThroughTheWholeCycle ()
  {
    const int Half = ImperialConstants.MomentsPerCycle / 2;

    for (var moments = 0; moments < ImperialConstants.MomentsPerCycle; moments += 97)
    {
      ImperialInstant instant = ImperialInstant.FromMoments (moments);

      Assert.Equal (expected: instant.AddMoments (Half).Time, actual: instant.ToUndersideTime ());
    }
  }
}
