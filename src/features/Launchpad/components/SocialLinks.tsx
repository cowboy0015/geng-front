import { useState, memo, useRef, useCallback } from 'react'
import { Box, Flex, Link, Img, SystemStyleObject } from '@chakra-ui/react'
import { colors } from '@/theme/cssVariables/colors'
import StarIcon from '@/icons/misc/StarIcon'
import TelegrameIcon from '@/icons/misc/TelegrameIcon'
import TwitterIcon from '@/icons/misc/TwitterIcon'
import WebIcon from '@/icons/misc/WebIcon'
import NextLink from 'next/link'
import { useDialogsStore } from '@/store'
import { DialogTypes } from '@/constants/dialogs'
import { getMintWatchList, setMintWatchList } from '../utils'
import { useEvent } from '@/hooks/useEvent'
import { LaunchpadPoolInitParam } from '@raydium-io/raydium-sdk-v2'
import { set } from '@project-serum/anchor/dist/utils/features'

export const SocialLinks = memo(
  ({
    platformInfo,
    twitter,
    website,
    telegram,
    mint,
    sx
  }: {
    platformInfo?: {
      feeRate: string
      img: string
      name: string
      platformClaimFeeWallet: string
      pubKey: string
      web: string
    }
    twitter?: string
    website?: string
    telegram?: string
    mint: string
    sx?: SystemStyleObject
  }) => {
    const openDialog = useDialogsStore((s) => s.openDialog)
    const [watchList, setWatchList] = useState(getMintWatchList())
    const watchListRef = useRef(getMintWatchList())

    // 更新本地存储和状态的统一函数
    const updateMintWatchList = useEvent((newList: string[]) => {
      // 去重
      const uniqueList = Array.from(new Set(newList.filter(mint => 
        mint && mint.trim().length >= 32
      )));
      
      console.log('Updating watch list:', uniqueList);
      
      // 更新 ref
      watchListRef.current = uniqueList;
      
      // 更新本地存储
      setMintWatchList(uniqueList);
    });

    // 修改后的 onUpdateWatchList 函数
    const onUpdateWatchList = useCallback((mint: string, isAdd: boolean) => {
      // 每次更新前从 localStorage 读取最新值，避免多个组件实例状态不同步
      const currentList = getMintWatchList();
      let updatedList;
      if (isAdd && !currentList.includes(mint)) {
        updatedList = [...currentList, mint];
      } else {
        updatedList = currentList.filter((item) => item !== mint);
      }
      // 使用更新后的列表调用统一的更新函数
      updateMintWatchList(updatedList);
      // 更新本地状态以保持 UI 同步
      setWatchList(updatedList);
    }, []);

    return (
      <Flex color={colors.textLaunchpadLink} alignItems="center" sx={sx}>
        {/* {platformInfo && platformInfo.pubKey !== LaunchpadPoolInitParam.platformId.toBase58() ? (
          <Img width="14px" src={platformInfo.img} />
        ) : null} */}
        {twitter ? (
          <Link
            as={NextLink}
            href={twitter}
            isExternal
            onClick={(e) => {
              e.stopPropagation()
            }}
          >
            <TwitterIcon color={colors.textLaunchpadLink} />
          </Link>
        ) : null}
        {website ? (
          <Box
            cursor="pointer"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              openDialog(DialogTypes.ThirdPartyWarning({ url: website }))
            }}
          >
            <WebIcon color={colors.textLaunchpadLink} />
          </Box>
        ) : null}
        {telegram ? (
          <Link
            as={NextLink}
            href={telegram}
            isExternal
            onClick={(e) => {
              e.stopPropagation()
            }}
          >
            <TelegrameIcon color={colors.textLaunchpadLink} />
          </Link>
        ) : null}
        <Box
          cursor="pointer"
          onClick={(e) => {
            e.preventDefault()
            e.stopPropagation()
            onUpdateWatchList(mint, !watchList.includes(mint))
          }}
        >
          <StarIcon selected={watchList.includes(mint)} />
        </Box>
      </Flex>
    )
  }
)
