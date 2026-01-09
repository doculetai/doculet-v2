'use client'

import React, { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'

// Dynamically import react-slick only on client side to avoid server-side build issues
const Slider = dynamic(() => import('react-slick'), { ssr: false })

// Import CSS only on client side
if (typeof window !== 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('slick-carousel/slick/slick.css')
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('slick-carousel/slick/slick-theme.css')
}

interface ImageCarouselProps {
  images: {
    src: string
    alt: string
    width: number
    height: number
  }[]
}

const ImageCarousel: React.FC<ImageCarouselProps> = ({ images }) => {
  const [isMounted, setIsMounted] = useState(false)

  useEffect(() => {
    setIsMounted(true)
  }, [])

  const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 5,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 2000,
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 1,
          infinite: true,
          dots: true,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 1,
        },
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  }

  if (!isMounted) {
    return (
      <div className="container mx-auto py-12">
        <div className="flex gap-4">
          {images.map((image, index) => (
            <div key={index} className="px-4">
              <Image src={image.src} alt={image.alt} width={image.width} height={image.height} />
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-12">
      <Slider {...settings}>
        {images.map((image, index) => (
          <div key={index} className="px-4">
            <Image src={image.src} alt={image.alt} width={image.width} height={image.height} />
          </div>
        ))}
      </Slider>
    </div>
  )
}

export default ImageCarousel
