import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	reactCompiler: true,
	transpilePackages: ['@shared/ui']
}

export default nextConfig
