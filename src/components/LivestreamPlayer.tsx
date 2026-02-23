import React, {useState} from 'react'
import { Box, IconButton, Flex, Text, useColorMode } from '@chakra-ui/react'
import { X } from 'react-feather'
import { LivestreamInfo } from '@/utils/livestream'
import { colors } from '@/theme/cssVariables'
import Close from '@/icons/misc/Close'

interface LivestreamPlayerProps {
  livestreamInfo: LivestreamInfo
  onRemove?: () => void
}

export default function LivestreamPlayer({ livestreamInfo, onRemove }: LivestreamPlayerProps) {
  const [showConfirm, setShowConfirm] = useState(false)
  const { colorMode } = useColorMode()
  const isLight = colorMode === 'light'
  const handleRequestRemove = () => {
    setShowConfirm(true)
  }

  const handleConfirmYes = () => {
    setShowConfirm(false)
    onRemove?.()
  }

  const handleConfirmNo = () => {
    setShowConfirm(false)
  }
  return (
    <Box
      position="relative"
      width="100%"
      borderRadius="12px"
      overflow="hidden"
      background={colors.backgroundDark}
      border={isLight ? '1px solid #BFD2FF80' : '1px solid #ABC4FF1A'}
      mb={4}
    >
      <Box
        position="relative"
        width="100%"
        paddingBottom="56.25%" // 16:9 aspect ratio
        height={0}
        overflow="hidden"
      >
        <Box
          as="iframe"
          position="absolute"
          top={0}
          left={0}
          width="100%"
          height="100%"
          src={livestreamInfo.embedUrl}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          frameBorder="0"
          style={{
            border: 'none'
          }}
        />
      </Box>
      {onRemove && (
        <Flex
          position="absolute"
          bottom={2}
          right={2}
          alignItems="center"
          gap={2}
          background={colors.backgroundLight}
          borderRadius="8px"
          p={2}
          opacity={0.9}
          _hover={{ opacity: 1 }}
        >
          <Text fontSize="xs" color={colors.textSecondary}>
            {'Remove'}
          </Text>
          <IconButton
            aria-label="Remove livestream"
            size="xs"
            variant="ghost"
            onClick={handleRequestRemove}
            color={colors.textSecondary}
            _hover={{ color: colors.semanticError }}
            icon={<Close width={12} height={12} />}
          />
        </Flex>
      )}
      {showConfirm && (
        <Flex
          position="absolute"
          inset={0}
          bg="rgba(0, 0, 0, 0.45)"
          align="center"
          justify="center"
          zIndex={3}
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
            <Text
              textAlign="center"
              color="#FFFFFF"
              fontSize="sm"
              mb={4}
            >
              Are you sure you want to remove this stream?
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

