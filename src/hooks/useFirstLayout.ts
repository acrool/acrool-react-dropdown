import {RefObject, useEffect, useRef} from 'react';

/**
 * 元素第一次有尺寸時呼叫一次
 * 給「掛上去的當下還沒顯示」的情況用：外層 (例如彈出面板) 先以 display: none 掛上內容，
 * 那時捲動、量尺寸都沒有作用，等它顯示出來再做一次。一開始就看得到的不會呼叫
 * @param ref 要觀察的元素
 * @param onLayout 第一次有尺寸時要做的事
 */
const useFirstLayout = (ref: RefObject<HTMLElement | null>, onLayout: () => void) => {
    const onLayoutRef = useRef(onLayout);
    onLayoutRef.current = onLayout;

    useEffect(() => {
        const el = ref.current;
        if(!el || typeof ResizeObserver === 'undefined') return;
        if(el.offsetHeight > 0) return;

        const observer = new ResizeObserver(() => {
            if(el.offsetHeight === 0) return;

            observer.disconnect();
            onLayoutRef.current();
        });
        observer.observe(el);

        return () => observer.disconnect();
    }, []);
};

export default useFirstLayout;
