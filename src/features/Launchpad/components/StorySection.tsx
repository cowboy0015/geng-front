import React, { useMemo, useState } from 'react'
import { Box, Flex, Text, Image, IconButton, useColorMode } from '@chakra-ui/react'
import { LivestreamRecord } from '@/hooks/launchpad/useLivestream'
import { parseLivestreamUrl } from '@/utils/livestream'
import { colors } from '@/theme/cssVariables'
import Close from '@/icons/misc/Close'

interface StorySectionProps {
  livestreams: LivestreamRecord[]
  onPlay: (url: string) => void
  onDelete?: (id: number) => Promise<any> 
  isCreator?: boolean
  currentWallet?: string
}

const getThumbnail = (url: string) => {
  const info = parseLivestreamUrl(url, 'story')
  if (!info) return '/images/video-placeholder.png' // Fallback or create a placeholder

  // --- Youtube ---
  if (info.type === 'youtube') {
    return `https://img.youtube.com/vi/${info.videoId}/mqdefault.jpg`
  }
  
  // --- Tiktok ---
  if (info.type === 'tiktok') {
    console.log('Getting TikTok thumbnail for URL:', info.originalUrl)
    return `/api/tiktok/cover?url=${encodeURIComponent(info.originalUrl)}`
  }
  // For Twitch or others, we might need a generic image if we can't easily get a thumbnail
  // Twitch requires API for thumbnails usually
  return 'https://static-cdn.jtvnw.net/ttv-static/404_preview-320x180.jpg' // Generic Twitch or fallback
}

export default function StorySection({ livestreams, onPlay, onDelete, isCreator, currentWallet }: StorySectionProps) {
  const { colorMode } = useColorMode()
  const isLight = colorMode === 'light'

  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)

  // Sort by create_time desc (newest first)
  const sortedStories = useMemo(() => {
    return [...livestreams].sort((a, b) => {
        const timeA = a.create_time || new Date(a.created_at).getTime() / 1000
        const timeB = b.create_time || new Date(b.created_at).getTime() / 1000
        return timeB - timeA
    })
  }, [livestreams])

  if (sortedStories.length === 0) return null

  const handleConfirmYes = async () => {
    if (!onDelete || pendingDeleteId == null) {
      setPendingDeleteId(null)
      return
    }
    try {
      await onDelete(pendingDeleteId)
    } finally {
      setPendingDeleteId(null)
    }
  }

  const handleConfirmNo = () => {
    setPendingDeleteId(null)
  }

  return (
    <Box width="100%" mt={2} position="relative">
      <Text 
        fontSize="16px" 
        fontWeight="700" 
        color={isLight ? colors.textPrimary : colors.textPrimary}
        mb={3}
      >
        Story
      </Text>
      <Box
        overflowX="auto"
        overflowY="hidden"
        pb={2}
        css={{
          '&::-webkit-scrollbar': {
            height: '4px',
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent',
          },
          '&::-webkit-scrollbar-thumb': {
            background: colors.textSecondary,
            borderRadius: '2px',
          },
        }}
      >
        <Flex 
          gap={4} 
          flexWrap="nowrap"
        >
          {sortedStories.map((story) => (
            <Box 
              key={story.id} 
              position="relative" 
              minW="160px" 
              maxW="160px"
              flex="0 0 auto"
              cursor="pointer"
              role="group"
            >
              <Box 
                  borderRadius="8px" 
                  overflow="hidden" 
                  position="relative"
                  paddingBottom="56.25%" // 16:9
                  bg="black"
                  onClick={() => onPlay(story.url)}
                  border={isLight ? '1px solid #BFD2FF80' : '1px solid #ABC4FF1A'}
              >
                  <Image
                      src={getThumbnail(story.url)}
                      position="absolute"
                      top={0}
                      left={0}
                      width="100%"
                      height="100%"
                      objectFit="cover"
                      fallbackSrc="https://via.placeholder.com/160x90?text=Video"
                    />
                    {/* Play icon overlay */}
                    <Flex
                      position="absolute"
                      top="0"
                      left="0"
                      right="0"
                      bottom="0"
                      alignItems="center"
                      justifyContent="center"
                      opacity={0}
                      bg="rgba(0,0,0,0.3)"
                      _groupHover={{ opacity: 1 }}
                      transition="opacity 0.2s"
                    >
                      <Box 
                          w={0} 
                          h={0} 
                          borderTop="8px solid transparent"
                          borderBottom="8px solid transparent"
                          borderLeft="12px solid white"
                      />
                    </Flex>
              </Box>

              {/* Delete button - show if current wallet is owner */}
              {currentWallet && story.wallet === currentWallet && (
                  <IconButton
                      aria-label="Delete story"
                      icon={<Close width={10} height={10} />}
                      size="xs"
                      position="absolute"
                      top={1}
                      right={1}
                      bg="rgba(0,0,0,0.5)"
                      color="white"
                      _hover={{ bg: colors.semanticError }}
                      onClick={(e) => {
                          e.stopPropagation()
                          setPendingDeleteId(story.id)
                      }}
                      minW="20px"
                      h="20px"
                      borderRadius="full"
                  />
              )}
              
              {/* Timestamp or info if needed, the UI shows something at bottom right but it looks like video duration. 
                  We don't have duration, but we can show 'ago' time */}
              {/* <Text fontSize="xs" color={colors.textSecondary} mt={1} noOfLines={1}>
                  {createTimeDiff(story.created_at)} ago
              </Text> */}
            </Box>
          ))}
        </Flex>
      </Box>
      {pendingDeleteId !== null && (
        <Flex
          position="absolute"
          inset={0}
          bg="rgba(0, 0, 0, 0.45)"
          align="center"
          justify="center"
          zIndex={5}
        >
          <Box
            w="100%"
            maxW="460px"
            mx={4}
            px={8}
            py={5}
            borderRadius="24px"
            bg="rgba(0, 0, 0, 0.65)"
          >
            <Text textAlign="center" color="#FFFFFF" fontSize="sm" mb={4}>
              Are you sure you want to delete this video?
            </Text>

            <Flex justify="flex-end" gap={8}>
              <Text
                as="button"
                type="button"
                fontSize="sm"
                color="#FFFFFF"
                _hover={{ textDecoration: 'underline' }}
                onClick={handleConfirmYes}
              >
                Yes
              </Text>
              <Text
                as="button"
                type="button"
                fontSize="sm"
                color="#FFFFFF"
                _hover={{ textDecoration: 'underline' }}
                onClick={handleConfirmNo}
              >
                No
              </Text>
            </Flex>
          </Box>
        </Flex>
      )}
    </Box>
  )
}

