'use client'

import Image from 'next/image'

const Avatar = ({ 
  user, 
  size = 'md', 
  className = '', 
  showBorder = false,
  onClick = null 
}) => {
  // Size configurations
  const sizeClasses = {
    xs: 'w-6 h-6 text-xs',
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-20 h-20 text-xl',
    '2xl': 'w-24 h-24 text-2xl',
    '3xl': 'w-32 h-32 text-3xl'
  }

  // Generate initials from user's name
  const getInitials = (firstName, lastName, email) => {
    if (firstName && lastName) {
      return (firstName.charAt(0) + lastName.charAt(0)).toUpperCase()
    }
    if (firstName) {
      return firstName.charAt(0).toUpperCase()
    }
    if (email) {
      return email.charAt(0).toUpperCase()
    }
    return 'U'
  }

  // Check if user has a profile image
  const hasProfileImage = () => {
    return user?.avatar && 
           user.avatar !== '/default-avatar.png' && 
           !user.avatar.includes('default') &&
           user.avatar.trim() !== ''
  }

  // Generate background color based on initials for consistency
  const getBackgroundColor = (initials) => {
    const colors = [
      'bg-gradient-to-br from-blue-500 to-blue-600',
      'bg-gradient-to-br from-green-500 to-green-600',
      'bg-gradient-to-br from-purple-500 to-purple-600',
      'bg-gradient-to-br from-pink-500 to-pink-600',
      'bg-gradient-to-br from-indigo-500 to-indigo-600',
      'bg-gradient-to-br from-yellow-500 to-yellow-600',
      'bg-gradient-to-br from-red-500 to-red-600',
      'bg-gradient-to-br from-teal-500 to-teal-600'
    ]
    
    const index = initials.charCodeAt(0) % colors.length
    return colors[index]
  }

  const initials = getInitials(user?.firstName, user?.lastName, user?.email)
  const backgroundColorClass = getBackgroundColor(initials)
  const sizeClass = sizeClasses[size] || sizeClasses.md
  const borderClass = showBorder ? 'border-2 border-border' : ''
  const cursorClass = onClick ? 'cursor-pointer' : ''

  return (
    <div 
      className={`${sizeClass} rounded-full overflow-hidden flex items-center justify-center ${borderClass} ${cursorClass} ${className}`}
      onClick={onClick}
    >
      {hasProfileImage() ? (
        <Image
          src={user.avatar}
          alt={`${user?.firstName || 'User'} avatar`}
          width={size === '3xl' ? 128 : size === '2xl' ? 96 : size === 'xl' ? 80 : size === 'lg' ? 64 : size === 'md' ? 40 : size === 'sm' ? 32 : 24}
          height={size === '3xl' ? 128 : size === '2xl' ? 96 : size === 'xl' ? 80 : size === 'lg' ? 64 : size === 'md' ? 40 : size === 'sm' ? 32 : 24}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className={`w-full h-full ${backgroundColorClass} flex items-center justify-center text-white font-semibold`}>
          {initials}
        </div>
      )}
    </div>
  )
}

export default Avatar
