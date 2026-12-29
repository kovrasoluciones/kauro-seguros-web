export interface BrandMarkProps {
    size?: number
    className?: string
    fillOpacity?: number
}

export function BrandMark({
    size = 40,
    className = 'brand-mark',
    fillOpacity = 0.16,
}: BrandMarkProps) {
    return (
        <svg
            className={className}
            viewBox="0 0 40 40"
            width={size}
            height={size}
            fill="none"
            aria-hidden="true"
        >
            <path
                d="M20 3L6 8.6V18.8C6 27.6 12 34.4 20 37C28 34.4 34 27.6 34 18.8V8.6L20 3Z"
                fill="currentColor"
                fillOpacity={fillOpacity}
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinejoin="round"
            />
            <path
                d="M14.5 20.5L18.2 24.2L26 16"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    )
}
