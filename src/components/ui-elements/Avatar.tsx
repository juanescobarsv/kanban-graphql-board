import React from "react";

type AvatarSize = "s" | "m" | "l";

interface AvatarProps {
	avatarName?: string;
	size?: AvatarSize;
	text?: string;
	className?: string;
}

const Avatar = ({ avatarName, size = "m", text, className }: AvatarProps) => {
	const avatarClasses = ["avatar"];
	avatarClasses.push(`avatar--size-${size}`);

	if (className) {
		avatarClasses.push(className);
	}

	let pixelSize: string;
	switch (size) {
		case "s":
			pixelSize = "32";
			break;
		case "m":
			pixelSize = "40";
			break;
		case "l":
			pixelSize = "48";
			break;
		default:
			pixelSize = "40";
	}

	const finalImageUrl: string =
		(avatarName
			? `https://robohash.org/${encodeURIComponent(avatarName)}.png?set=set3&size=96x96`
			: "") || `https://placehold.co/${pixelSize}x${pixelSize}/cccccc/000000?text=User`;

	// Fallback image in case the provided src fails to load
	const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>): void => {
		const fallback = `https://placehold.co/${pixelSize}x${pixelSize}/cccccc/000000?text=User`;
		// Setting it again after it failed too would retry forever.
		if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
	};

	return (
		<div className='avatar-wrapper'>
			<img
				src={finalImageUrl}
				alt={text ? "" : "User Avatar"}
				className={avatarClasses.join(" ")}
				onError={handleError}
			/>
			{text && <span className='avatar__text'>{text}</span>}
		</div>
	);
};

export default Avatar;
