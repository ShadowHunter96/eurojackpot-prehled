type NumberBallProps = {
  value: number
  variant?: 'main' | 'euro'
  size?: 'small' | 'regular' | 'large'
}

export function NumberBall({ value, variant = 'main', size = 'regular' }: NumberBallProps) {
  return <span className={`number-ball number-ball-${variant} number-ball-${size}`}>{value}</span>
}
