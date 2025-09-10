import React, { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  maxStars?: number;
  size?: number;
  className?: string;
}

const StarRatingInput: React.FC<StarRatingInputProps> = ({
  value,
  onChange,
  maxStars = 5,
  size = 28, // Increased default size for bigger stars
  className,
}) => {
  const [hoverValue, setHoverValue] = useState<number | undefined>(undefined);

  const handleClick = (index: number) => {
    const newRating = index + 1;
    onChange(newRating);
  };

  const handleMouseMove = (index: number) => {
    setHoverValue(index + 1);
  };

  const handleMouseLeave = () => {
    setHoverValue(undefined);
  };

  const displayValue = hoverValue !== undefined ? hoverValue : value;

  return (
    <div
      className={cn("flex items-center space-x-1", className)} // Added space-x-1 for spacing between stars
      onMouseLeave={handleMouseLeave}
    >
      {Array.from({ length: maxStars }, (_, index) => {
        const starValue = index + 1;
        const isFilled = displayValue >= starValue;

        return (
          <div
            key={index}
            className="relative cursor-pointer"
            onMouseMove={() => handleMouseMove(index)}
            onClick={() => handleClick(index)}
          >
            <Star
              size={size}
              className={cn(
                "text-gray-300", // Default empty star color
                isFilled && "text-yellow-400 fill-yellow-400" // Full star color
              )}
            />
          </div>
        );
      })}
    </div>
  );
};

export default StarRatingInput;
