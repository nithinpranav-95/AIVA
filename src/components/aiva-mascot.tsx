import mascot from "@/assets/aiva-no-bubbles.png";

export function AivaMascot({ className, moodClass, meltdown = false }: {
  className: string;
  moodClass: string;
  meltdown?: boolean;
}) {
  return (
    <span className={`relative inline-block shrink-0 ${className}`}>
      <img src={mascot} alt="AIVA" width={1024} height={1024}
        className={`h-full w-full object-contain ${meltdown ? "mascot-meltdown" : moodClass}`} />
      {meltdown && <img src={mascot} alt="" aria-hidden="true" width={1024} height={1024}
        className="mascot-glitch-echo absolute inset-0 h-full w-full object-contain" />}
    </span>
  );
}