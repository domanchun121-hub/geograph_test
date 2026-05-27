import { formatStars } from "../training";

export function StarRating({ label, reason, stars }: { label: string; reason: string; stars: number }) {
  return (
    <div className="star-rating" aria-label={`星级评价：${label}`}>
      <strong>{formatStars(stars)}</strong>
      <span>{label}</span>
      <p>{reason}</p>
    </div>
  );
}
