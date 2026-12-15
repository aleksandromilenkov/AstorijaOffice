import Box from '@mui/material/Box'
import FacebookIcon from '@mui/icons-material/Facebook'
import InstagramIcon from '@mui/icons-material/Instagram'
import { company } from '@/content'

const IG_GRADIENT = 'linear-gradient(45deg, #f9ce34 0%, #ee2a7b 50%, #6228d7 100%)'

const NETWORKS = [
  { key: 'facebook', name: 'Facebook', href: company.profiles.facebook, Icon: FacebookIcon, bg: '#1877f2' },
  { key: 'instagram', name: 'Instagram', href: company.profiles.instagram, Icon: InstagramIcon, bg: IG_GRADIENT },
]

/**
 * The shop's Facebook and Instagram, opening in a new tab.
 * `compact`: round icon buttons (footer); otherwise pills with the network's name.
 */
export default function SocialLinks({ compact = false, sx }) {
  return (
    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', ...sx }}>
      {NETWORKS.map(({ key, name, href, Icon, bg }) => (
        <Box
          key={key}
          component="a"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Асторија на ${name}`}
          title={`Асторија на ${name}`}
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            color: '#fff',
            textDecoration: 'none',
            fontWeight: 700,
            fontSize: '0.88rem',
            background: bg,
            transition: 'transform 0.2s, filter 0.2s',
            '&:hover': { transform: 'translateY(-2px)', filter: 'brightness(1.1)' },
            ...(compact
              ? { width: 40, height: 40, borderRadius: '50%' }
              : { px: 1.75, py: 1, borderRadius: 2 }),
          }}
        >
          <Icon sx={{ fontSize: compact ? 22 : 20 }} />
          {compact ? null : name}
        </Box>
      ))}
    </Box>
  )
}
