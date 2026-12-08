/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { getProductPhotoFile, getProductIconFile } from '../utils/imageMapping';
import { useApp } from '../context/AppContext';

export { getProductPhotoFile, getProductIconFile };
export { getProductImageFile } from '../utils/imageMapping';

interface ProductIconGridProps {
  itemId?: string;
  category: string;
  name: string;
  imageUrl?: string;
  imageEmoji?: string;
  forceMode?: 'photo' | 'icon';
  className?: string;
}

export const ProductIconGrid: React.FC<ProductIconGridProps> = ({ 
  itemId, 
  category, 
  name, 
  imageUrl, 
  imageEmoji = '🍽️',
  forceMode, 
  className = "w-full h-full" 
}) => {
  const { settings } = useApp();
  const [photoError, setPhotoError] = useState(false);
  const [iconError, setIconError] = useState(false);

  const visualMode = forceMode || settings?.posVisualMode || 'photo';

  // Compute realistic photo source
  const photoSrc = (imageUrl && imageUrl.startsWith('/assets/aistudio/photos/'))
    ? imageUrl
    : getProductPhotoFile(itemId);

  // Compute gold-rimmed icon source
  const iconSrc = getProductIconFile(itemId, category);

  // If user selected icon mode or photo failed, show gold-rimmed icon
  const showIcon = visualMode === 'icon' || photoError;

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-[#181512] flex items-center justify-center select-none shadow-inner ${className}`}>
      {!showIcon ? (
        <img 
          src={photoSrc} 
          alt={name} 
          className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          onError={() => setPhotoError(true)}
        />
      ) : !iconError ? (
        <img 
          src={iconSrc} 
          alt={name} 
          className="w-full h-full object-contain p-1 transition-transform duration-300 hover:scale-105 drop-shadow-md"
          onError={() => setIconError(true)}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-2 text-center">
          <span className="text-3xl drop-shadow">{imageEmoji}</span>
          <span className="text-[10px] font-bold text-stone-400 mt-1 uppercase tracking-tighter truncate max-w-full">
            {category}
          </span>
        </div>
      )}
    </div>
  );
};
