export function reviewScoreLabel(average: number) {
  if (average >= 4.5) return "Exceptional";
  if (average >= 4.0) return "Excellent";
  if (average >= 3.5) return "Very good";
  if (average >= 3.0) return "Good";
  return "Fair";
}
