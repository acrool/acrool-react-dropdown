import {useEffect, useState} from 'react';

/**
 * 進場動畫的總長：最長的延遲 (330ms) + 單列的時長 (280ms)，跑完就拿掉標記，
 * 之後才出現的選項 (例如篩選) 不會再播一次
 */
const REVEAL_DURATION = 650;

/**
 * 載入結束後，選項要不要播進場動畫
 * 只有「載入中 → 載入完」那一次是 true，一開始就有選項不播
 * @param isLoading 選項是否還在載入
 */
const useLoadingReveal = (isLoading: boolean) => {
    const [prevIsLoading, setPrevIsLoading] = useState(isLoading);
    const [isRevealing, setIsRevealing] = useState(false);

    // 在 render 時比對，載入完的那一次 render 就帶上標記 (放 effect 會先畫一格沒有動畫的選項)
    if(prevIsLoading !== isLoading){
        setPrevIsLoading(isLoading);
        setIsRevealing(prevIsLoading && !isLoading);
    }

    useEffect(() => {
        if(!isRevealing) return;

        const timer = window.setTimeout(() => setIsRevealing(false), REVEAL_DURATION);
        return () => window.clearTimeout(timer);
    }, [isRevealing]);

    return isRevealing;
};

export default useLoadingReveal;
