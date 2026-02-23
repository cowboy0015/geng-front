import React, { ChangeEvent, useState, useEffect } from 'react'
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalBody,
  Button,
  Input,
  Grid,
  Text,
  Flex,
  Box,
  Image,
  Select
} from '@chakra-ui/react'
import { DialogProps, AddLivestreamDialogProps } from '@/constants/dialogs'
import { parseLivestreamUrl, MediaType } from '@/utils/livestream'
import { toastSubject } from '@/hooks/toast/useGlobalToast'

export const AddLivestreamDialog: React.FC<DialogProps<AddLivestreamDialogProps>> = ({
  setIsOpen,
  onAddLivestream,
  hasExistingLivestream = false,
}) => {
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [currentTab, setCurrentTab] = useState<MediaType>('live')
  const [platform, setPlatform] = useState<'youtube'>('youtube')

  const hasUrl = url.trim().length > 0
  const isLiveTab = currentTab === 'live'
  const disableForExistingLive = isLiveTab && hasExistingLivestream
  const isConfirmDisabled = !hasUrl || disableForExistingLive

  const colors = {
    neonGreen: '#65D11A',   // 亮绿色
    mutedGreen: '#7A8659',  // 橄榄绿底
    modalBg: '#5C5C5C',     // 灰色卡片背景
    inputBg: '#343434',     // 输入框背景深灰
    textWhite: '#FFFFFF',
    textGrey: '#D4D4D4',
    btnGrey: '#D0D0D0'      // Confirm 按钮灰
  }

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value
    setUrl(inputValue)
    setError(null)
  }

  const handleAddLivestream = () => {
    if (!url.trim()) {
      setError(currentTab === 'live' ? 'Please enter a livestream URL' : 'Please enter a story URL')
      return
    }

    const livestreamInfo = parseLivestreamUrl(url.trim(), currentTab)
    if (!livestreamInfo) {
      setError(
        currentTab === 'live'
          ? 'Invalid URL. Please enter a valid YouTube livestream URL'
          : 'Invalid URL. Please enter a valid YouTube, TikTok or Twitch video URL'
      )
      return
    }

    onAddLivestream?.(livestreamInfo)
    toastSubject.next({
      status: 'success',
      title: currentTab === 'live' ? 'Livestream Added' : 'Story Added',
      description: `${currentTab === 'live' ? 'Livestream' : 'Story'} has been added successfully!`
    })
    setIsOpen(false)
    setUrl('')
    setError(null)
  }



  return (
    <Modal isOpen onClose={() => setIsOpen(false)} isCentered size="lg">
      <ModalOverlay bg="blackAlpha.800" />
      <ModalContent
        bg="transparent"
        boxShadow="none"
        borderRadius="0"
        maxWidth="560px"
      >
        <ModalBody p={0}>
          <Flex direction="column" align="center">
            <Flex align="center" mb={4} gap={2}>
              <Image
                src="/images/tv_live.png"
                alt="Add livestream"
                boxSize="20px"
              />
              <Text fontSize="lg" fontWeight="bold" color={colors.neonGreen}>
                Add livestream/video
              </Text>
            </Flex>

            <Box
              bg={colors.modalBg}
              borderRadius="24px"
              px={10}
              pt={8}
              pb={6}
              width="100%"
              color={colors.textWhite}
            >
              {/* 顶部胶囊 Tabs */}
              <Flex justifyContent="center" mb={5}>
                <Flex
                  bg={colors.mutedGreen}
                  borderRadius="999px"
                  width="320px"
                  height="44px"
                  overflow="hidden"
                >
                  <Button
                    flex={1}
                    borderRadius="999px"
                    bg={currentTab === 'live' ? colors.neonGreen : 'transparent'}
                    color={colors.textWhite}
                    fontSize="md"
                    fontWeight="bold"
                    height="100%"
                    _hover={{ opacity: 0.95 }}
                    _active={{ bg: colors.neonGreen }}
                    onClick={() => setCurrentTab('live')}
                  >
                    Add livestream
                  </Button>
                  <Button
                    flex={1}
                    borderRadius="999px"
                    bg={currentTab === 'story' ? colors.neonGreen : 'transparent'}
                    color={currentTab === 'story' ? colors.textWhite : '#C7D9A1'}
                    fontSize="md"
                    fontWeight="bold"
                    height="100%"
                    _hover={{ opacity: 0.95 }}
                    _active={{ bg: colors.neonGreen }}
                    onClick={() => setCurrentTab('story')}
                  >
                    Add Story
                  </Button>
                </Flex>
              </Flex>

              {/* 说明文案 */}
              <Text
                textAlign="center"
                fontSize="sm"
                color={colors.textGrey}
                mb={8}
                lineHeight="1.5"
              >
                {currentTab === 'live' ?
                'You can upload the link to your ongoing livestream on YouTube, Twitch, ' +
                'or TikTok here. By streaming live, you can promote your token in real time.'
                :
                'You can add promotional storys related to your token to help promote your coin.'}
              </Text>

              {/* 表单区域 */}
              <Grid rowGap={5}>
                {currentTab === 'live' && (<Box>
                  <Text fontSize="sm" fontWeight="bold" mb={2}>
                    Livestreaming platforms
                  </Text>
                  <Select
                    bg={colors.inputBg}
                    border="none"
                    borderRadius="18px"
                    height="48px"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value as 'youtube')}
                    color={colors.textWhite}
                    _focus={{
                      border: `1px solid ${colors.neonGreen}`,
                      boxShadow: `0 0 0 1px ${colors.neonGreen}`
                    }}
                    iconColor={colors.textWhite}
                  >
                    <option value="youtube">YouTube</option>
                    {/* 以后要支持更多平台，在这里加：
                    <option value="twitch">Twitch</option>
                    <option value="tiktok">TikTok</option>
                    */}
                  </Select>
                </Box>
                )}
                {/* URL 输入 */}
                <Box>
                  <Text fontSize="sm" fontWeight="bold" mb={2}>
                    {currentTab === 'live' ? 'Livestream link' : 'Video link'}
                  </Text>
                  <Input
                    bg={colors.inputBg}
                    border="none"
                    borderRadius="18px"
                    height="48px"
                    w="100%"
                    value={url}
                    onChange={handleInputChange}
                    placeholder={
                      currentTab === 'live'
                        ? 'Paste your livestream link here...'
                        : 'Paste your story video link here...'
                    }
                    _placeholder={{ color: '#838383' }}
                    color={colors.textWhite}
                    _focus={{
                      border: `1px solid ${colors.neonGreen}`,
                      boxShadow: `0 0 0 1px ${colors.neonGreen}`
                    }}
                  />
                  {error && (
                    <Text mt="2" color="red.300" fontSize="xs">
                      {error}
                    </Text>
                  )}
                </Box>
              </Grid>

              {/* Confirm 按钮 */}
              <Button
                mt={10}
                width="100%"
                height="48px"
                bg={isConfirmDisabled ? colors.btnGrey : '#00FFA0'}
                color={colors.textWhite}
                fontSize="lg"
                fontWeight="bold"
                borderRadius="12px"
                _hover={isConfirmDisabled ? { bg: colors.btnGrey } : { opacity: 0.8 }}
                _active={{ bg: '#C8C8C8' }}
                isDisabled={isConfirmDisabled}
                _disabled={{
                  bg: colors.btnGrey,
                  color: colors.textWhite,
                  opacity: 0.7,
                  cursor: 'not-allowed'
                }}
                onClick={handleAddLivestream}
              >
                Confirm
              </Button>
              {disableForExistingLive && (
                <Text
                  mt={3}
                  textAlign="center"
                  color="red.300"
                  fontSize="xs"
                >
                  A livestream already exists for this token, so it cannot be added again
                </Text>
              )}
            </Box>
          </Flex>
        </ModalBody>
      </ModalContent>
    </Modal>
  )
}
