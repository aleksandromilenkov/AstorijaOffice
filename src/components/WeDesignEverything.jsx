'use client'

import { useEffect, useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import { weDesign } from '@/content'
import CheckroomIcon from '@mui/icons-material/Checkroom'
import CreateIcon from '@mui/icons-material/Create'
import FaceIcon from '@mui/icons-material/Face'
import DescriptionIcon from '@mui/icons-material/Description'
import Inventory2Icon from '@mui/icons-material/Inventory2'
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag'
import CoffeeIcon from '@mui/icons-material/Coffee'
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth'
import SellIcon from '@mui/icons-material/Sell'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'

const ITEM_ICONS = { Checkroom: CheckroomIcon, Create: CreateIcon, Face: FaceIcon, Description: DescriptionIcon, Inventory2: Inventory2Icon, ShoppingBag: ShoppingBagIcon, Coffee: CoffeeIcon, CalendarMonth: CalendarMonthIcon, Sell: SellIcon, AutoAwesome: AutoAwesomeIcon, MoreHoriz: MoreHorizIcon }

function ItemIcon({ name }) {
  const Icon = ITEM_ICONS[name]
  return Icon ? <Icon sx={{ fontSize: '1.05em', opacity: 0.85 }} /> : null
}

const KEYFRAMES = `
@keyframes wde-fadeUp {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes wde-pillIn {
  from { opacity: 0; transform: translateY(10px) scale(0.92); }
  to   { opacity: 1; transform: translateY(0)   scale(1); }
}
@keyframes wde-gridPan {
  from { background-position: 0 0; }
  to   { background-position: 48px 48px; }
}
@keyframes wde-glow {
  0%, 100% { opacity: 0.12; transform: translate(-50%, -50%) scale(1); }
  50%       { opacity: 0.22; transform: translate(-50%, -50%) scale(1.12); }
}
@keyframes wde-orb1 {
  0%,100% { transform: translate(0,   0);   }
  33%     { transform: translate(18px, -14px); }
  66%     { transform: translate(-12px, 10px); }
}
@keyframes wde-orb2 {
  0%,100% { transform: translate(0,   0);   }
  33%     { transform: translate(-16px, 12px); }
  66%     { transform: translate(14px, -10px); }
}
`

export default function WeDesignEverything() {
  const [visible, setVisible] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { threshold: 0, rootMargin: '0px 0px -8% 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  return (
    <Box
      component="section"
      id="we-design-everything"
      ref={ref}
      sx={{
        position: 'relative',
        bgcolor: '#0a0a0a',
        overflow: 'hidden',
        py: { xs: 8, md: 12 },
      }}
    >
      <style>{KEYFRAMES}</style>

      {/* Animated grid pan */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage: `
            linear-gradient(rgba(215,31,43,0.06) 1px, transparent 1px),
            linear-gradient(90deg, rgba(215,31,43,0.06) 1px, transparent 1px)
          `,
          backgroundSize: '48px 48px',
          // repaints on every frame, so not on phones
          animation: { xs: 'none', md: 'wde-gridPan 8s linear infinite' },
          zIndex: 0,
        }}
      />

      {/* Center breathing glow */}
      <Box
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          width: '65vw',
          height: '65vw',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(215,31,43,0.18) 0%, transparent 65%)',
          animation: 'wde-glow 6s ease-in-out infinite',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      {/* Floating orbs */}
      <Box
        sx={{
          position: 'absolute',
          top: '15%',
          right: '8%',
          width: { xs: 120, md: 220 },
          height: { xs: 120, md: 220 },
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(179,18,29,0.18) 0%, transparent 70%)',
          animation: 'wde-orb1 9s ease-in-out infinite',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <Box
        sx={{
          position: 'absolute',
          bottom: '10%',
          left: '6%',
          width: { xs: 100, md: 180 },
          height: { xs: 100, md: 180 },
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(215,31,43,0.15) 0%, transparent 70%)',
          animation: 'wde-orb2 11s ease-in-out infinite',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />

      <Container maxWidth="md" sx={{ position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
          {/* Overline */}
          <Box
            sx={{
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(16px)',
              transition: 'opacity 0.6s ease, transform 0.6s ease',
            }}
          >
            <Typography
              sx={{
                fontSize: '0.65rem',
                letterSpacing: '0.25em',
                textTransform: 'uppercase',
                color: '#d71f2b',
                fontWeight: 700,
                mb: 2,
              }}
            >
              {weDesign.overline}
            </Typography>
          </Box>

          {/* title1 */}
          <Box
            sx={{
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(24px)',
              transition: 'opacity 0.65s ease 0.1s, transform 0.65s ease 0.1s',
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: '2.6rem', sm: '3.4rem', md: '4.2rem' },
                fontWeight: 800,
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
                color: '#fff',
                mb: 0.5,
              }}
            >
              {weDesign.title1}
            </Typography>
          </Box>

          {/* title2 — gradient + shimmer */}
          <Box
            sx={{
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(24px)',
              transition: 'opacity 0.65s ease 0.2s, transform 0.65s ease 0.2s',
              mb: { xs: 5, md: 7 },
              position: 'relative',
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: '2.6rem', sm: '3.4rem', md: '4.2rem' },
                fontWeight: 800,
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
                background: 'linear-gradient(90deg, #d71f2b 0%, #ff6b6b 50%, #d71f2b 100%)',
                backgroundSize: '200% auto',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: visible ? 'shimmer 4s linear infinite' : 'none',
                '@keyframes shimmer': {
                  from: { backgroundPosition: '0% center' },
                  to: { backgroundPosition: '200% center' },
                },
              }}
            >
              {weDesign.title2}
            </Typography>
          </Box>

          {/* Pills */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.2,
              justifyContent: 'center',
              maxWidth: 560,
            }}
          >
            {weDesign.items.map((item, i) => (
              <Box
                key={item.label}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 2.2,
                  py: 0.85,
                  borderRadius: 99,
                  border: '1px solid rgba(215,31,43,0.35)',
                  background: 'rgba(215,31,43,0.1)',
                  backdropFilter: 'blur(8px)',
                  fontSize: { xs: '0.82rem', md: '0.88rem' },
                  fontWeight: 500,
                  color: 'rgba(255,255,255,0.8)',
                  letterSpacing: '0.02em',
                  cursor: 'default',
                  opacity: visible ? 1 : 0,
                  animation: visible ? `wde-pillIn 0.5s ease backwards` : 'none',
                  animationDelay: `${0.35 + i * 0.055}s`,
                  transition:
                    'background 0.22s, border-color 0.22s, color 0.22s, transform 0.22s, box-shadow 0.22s',
                  '&:hover': {
                    background: 'rgba(215,31,43,0.3)',
                    borderColor: '#b3121d',
                    color: '#fff',
                    transform: 'translateY(-3px)',
                    boxShadow: '0 6px 22px rgba(215,31,43,0.35)',
                  },
                }}
              >
                <ItemIcon name={item.icon} /> {item.label}
              </Box>
            ))}
          </Box>

          {/* Bottom tagline */}
          <Box
            sx={{
              opacity: visible ? 1 : 0,
              transform: visible ? 'translateY(0)' : 'translateY(12px)',
              transition: `opacity 0.6s ease ${0.35 + weDesign.items.length * 0.055 + 0.1}s, transform 0.6s ease ${0.35 + weDesign.items.length * 0.055 + 0.1}s`,
              mt: 5,
            }}
          >
            <Typography
              sx={{
                fontSize: '0.85rem',
                color: 'rgba(255,255,255,0.3)',
                letterSpacing: '0.06em',
              }}
            >
              {weDesign.bottom}
            </Typography>
          </Box>
        </Box>
      </Container>
    </Box>
  )
}
