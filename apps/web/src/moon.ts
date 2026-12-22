const round = (x: number): number => Math.round(x * 100) / 100;

/** The outline of the lit part of the moon, on a disc of the given radius. A waxing moon is lit on the right. */
export const moonPath = (phase: number, radius: number): string => {
  const terminator = Math.cos(phase * 2 * Math.PI);
  const waxing = phase < 0.5;
  const crescent = terminator > 0;
  const width = round(Math.abs(terminator) * radius);
  return (
    `M0 ${-radius}A${radius} ${radius} 0 0 ${waxing ? 1 : 0} 0 ${radius}` +
    `A${width} ${radius} 0 0 ${waxing === crescent ? 0 : 1} 0 ${-radius}Z`
  );
};
