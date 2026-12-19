import React, {
    useState,
    useRef,
    useEffect,
    useCallback,
    startTransition,
    useMemo,
    ForwardedRef,
    ChangeEvent, FocusEvent
} from 'react';
import CSS from 'csstype';
import {clsx} from 'clsx';
import {
    getOptionStyle,
    getIndex,
    scrollIntoViewByGroup,
    getNextIndexValue,
    getPrevIndexValue,
    getFirstIndexValue,
    filterOptions, isEmpty, removeByIndex, checkIsMobile,
} from './utils';

import styles from './dropdown.module.scss';
import {CheckIcon} from './Icon';
import {IDropdownOption, TOption} from './types';
import {isGroupOptions} from './utils';
import useLocale from './locales';
import {EKeyboardKey} from './config';
import useComposition from './hooks/useComposition';
import useFirstLayout from './hooks/useFirstLayout';
import useLoadingReveal from './hooks/useLoadingReveal';
import ListSkeleton from './ListSkeleton';




interface IProps<T> {
    className?: string
    style?: CSS.Properties
    locale?: string
    onClick?: (value: T[], isDiff: boolean) => void
    onEnter?: (value: T[], isDiff: boolean) => void

    onSearchFieldBlur?: (e?: FocusEvent) => void
    onSearchFieldFocus?: (e?: FocusEvent) => void
    isSearchEnable?: boolean
    isCheckedEnable?: boolean
    isAvatarEnable?: boolean
    value?: T[] // Array<number,string> 或 null
    options?: Array<TOption<T>>
    searchTextPlaceholder?: string
    searchFieldLabel?: string
    noDataText?: string
    isLoading?: boolean
    loadingText?: string
    skeletonCount?: number
    isDark?: boolean
    isReverse?: boolean
}





/**
 * 多選下拉選擇器
 * @param className
 * @param style
 * @param options
 * @param onChange 選擇視窗當項目異動時
 * @param value Input Value
 * @param searchTextPlaceholder
 * @param searchFieldLabel 搜尋框的無障礙名稱 (預設同 searchTextPlaceholder)
 * @param noDataText 沒有選項時顯示的文字 (預設使用 locale 的內建文字)
 * @param isLoading 選項還在載入：列表改畫骨架列 (不畫選項與 noDataText)，載入完選項逐列進場
 * @param loadingText 載入中給讀屏軟體的文字 (預設使用 locale 的內建文字)
 * @param skeletonCount 骨架列數 (預設 5)
 * @param isReverse 上下反向模式
 * @param isDark 暗黑模式
 */
const DropdownMulti = <T extends unknown>({
    className,
    style,
    locale = 'en-US',
    options,
    value,
    onClick,
    onEnter,
    onSearchFieldBlur,
    onSearchFieldFocus,
    searchTextPlaceholder = 'type keyword...',
    searchFieldLabel,
    noDataText,
    isLoading = false,
    loadingText,
    skeletonCount = 5,
    isSearchEnable = false,
    isCheckedEnable = true,
    isAvatarEnable = false,
    isDark = false,
    isReverse = false,
}: IProps<T>) => {
    const {i18n} = useLocale(locale);
    const [keyword, setKeyword] = useState<string>('');
    const listRef = useRef<HTMLUListElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const rootRef = useRef<HTMLDivElement>(null);
    const defaultValue = value && value.length > 0 ? value[0]: undefined;
    const [focusValue, setFocusValue] = useState<T|undefined>(defaultValue);

    const {onCompositionFn, compositionStatusRef} = useComposition();
    const isRevealing = useLoadingReveal(isLoading);

    const filteredOptions = useMemo(() => filterOptions(options, keyword), [options, keyword]);


    useEffect(() => {
        window.setTimeout(() => {
            if(searchRef.current){
                searchRef.current.focus();
                return;
            }
            if(rootRef.current){
                rootRef.current.focus();
                return;
            }
        }, 10);
    }, []);


    useEffect(() => {
        // 移動到Focus位置
        startTransition(() => {
            if (typeof focusValue !== 'undefined' && listRef.current) {
                const {groupIndex, itemIndex} = getIndex(filteredOptions, focusValue);

                if(groupIndex >= 0){
                    scrollIntoViewByGroup(listRef.current, groupIndex, itemIndex);
                }

            }
        });
        
    }, [focusValue, filteredOptions]);

    // 掛上去時外層還沒顯示 (display: none) 的話，上面那一次捲動沒有作用，等列表顯示出來再捲一次
    useFirstLayout(listRef, () => {
        if (typeof focusValue === 'undefined' || !listRef.current) return;

        const {groupIndex, itemIndex} = getIndex(filteredOptions, focusValue);
        if(groupIndex >= 0){
            scrollIntoViewByGroup(listRef.current, groupIndex, itemIndex);
        }
    });



    /**
     * 設定搜尋關鍵字
     */
    const handleSetKeyword = useCallback((e: ChangeEvent<HTMLInputElement>) => {
        setKeyword(e.target.value);
    }, []);


    /**
     * 處理按鍵
     */
    const handleOnKeyDown = useCallback((e: React.KeyboardEvent) => {
        switch (e.key){
        case EKeyboardKey.Enter:
            handleOnEnter(focusValue, value)(e);
            break;

        case EKeyboardKey.ArrowUp:
            handleMove(isReverse ? 'down': 'up')(e);
            break;

        case EKeyboardKey.ArrowDown:
            handleMove(isReverse ? 'up' : 'down')(e);
            break;
        }
    }, [isReverse, focusValue, value, filteredOptions]);



    /**
     * 處理按下Enter
     */
    const handleOnEnter = useCallback((focusValue?: T, value?: T[]) => {

        return (e: React.KeyboardEvent) => {
            if(e.repeat) return;
            if(compositionStatusRef.current) return;

            e.stopPropagation();
            e.preventDefault();

            const index = value?.findIndex(rowVal => rowVal === focusValue) ?? -1;
            let formatValues: T[] = [];
            const convertValue = value ?? [];
            if(index >= 0){
                formatValues = removeByIndex(convertValue, index);
            }else if(focusValue){
                formatValues = [...convertValue, focusValue];
            }


            const isDiff = JSON.stringify(formatValues) !== JSON.stringify(value);
            if(onEnter){
                onEnter(formatValues, isDiff);
            }

        };

    }, []);
    

    /**
     * 清除
     */
    const handleOnClean = useCallback((e: React.KeyboardEvent) => {

        if(e.key === EKeyboardKey.Escape && !isEmpty(keyword)) {
            e.stopPropagation();
            setKeyword('');
        }
    }, [keyword]);



    /**
     * 處理上下移動
     */
    const handleMove = useCallback((direction: 'up'|'down') => {
        return (e: React.KeyboardEvent) => {
            e.stopPropagation();
            e.preventDefault();

            startTransition(() => {
                // 設定新的位置
                setFocusValue(curr => {
                    const {groupIndex, itemIndex} = getIndex(filteredOptions, curr);


                    if(itemIndex >= 0){
                        // 群組Options
                        if(direction === 'up'){
                            return getPrevIndexValue(filteredOptions, groupIndex, itemIndex);
                        }else if(direction === 'down'){
                            return getNextIndexValue(filteredOptions, groupIndex, itemIndex);
                        }
                    }

                    return getFirstIndexValue(filteredOptions);
                });

            });
        };
    }, [focusValue, filteredOptions]);


    /**
     * 處理點擊項目
     */
    const handleOnClick = useCallback((newValue?: T) => {

        return (e: React.MouseEvent) => {
            e.stopPropagation();
            e.preventDefault();

            const index = value?.findIndex(rowVal => rowVal === newValue) ?? -1;
            let formatValues: T[] = [];
            const convertValue = value ?? [];
            if(index >= 0){
                formatValues = removeByIndex(convertValue, index);
            }else if(typeof newValue !== 'undefined'){
                formatValues = [...convertValue, newValue];
            }

            const isDiff = JSON.stringify(formatValues) !== JSON.stringify(value);
            if(onClick){
                onClick(formatValues, isDiff);
            }
        };
            

    }, [onClick, value]);




    /**
     * 渲染子層 (兩種顯示方式子層顯示方式相同)
     * @param row
     */
    const renderOptionsButton = (row: IDropdownOption<T>) => {

        const isActive = value?.includes(row.value) ?? false;
        const isFocus = focusValue === row.value;

        return <li
            role="option"
            className={clsx(styles.listItem, {[styles.listItemActive]: isActive})}
            key={`option-${row.value}`}
            aria-selected={isActive}
            data-focus={isFocus ? true: undefined}
            onMouseDown={handleOnClick(row.value)}
            onMouseOver={() => setFocusValue(row.value)}
        >
            {isCheckedEnable && <div className={styles.listItemChecked}>
                {isActive && <CheckIcon/>}
            </div>
            }
            {isAvatarEnable && <div className={styles.listItemAvatar} style={getOptionStyle({avatarUrl: row.avatarUrl, color: row.color})}/>}
            <div className={clsx(styles.listItemText, {[styles.listItemTextPlaceholder]: row.value === ''})}>{row.nodeText ?? row.text}</div>
        </li>;
    };

    /**
     * 產生選單列表
     */
    const renderOptions = useCallback(() => {

        if(isLoading){
            return <ListSkeleton count={skeletonCount}/>;
        }

        const elOptions = filteredOptions
            ?.filter(option => isGroupOptions(option) ? !isEmpty(option.children): true)
            .map(option => {
                if(isGroupOptions(option)) {
                    return <li key={`group_${option.groupName}`} role="group">
                        <strong className={styles.listGroupName}>{option.groupName}</strong>
                        <ul className={styles.listGroupChildren} role="none">
                            {
                                option.children
                                    .map(row => renderOptionsButton(row))
                            }
                        </ul>
                    </li>;
                }

                return renderOptionsButton(option);

            });



        if(!elOptions || elOptions?.length === 0){
            // 無資料回傳
            return (<div
                key="no-data"
                className={styles.listItem}
                onClick={handleOnClick()}
            >
                <div className={clsx(styles.listItemText, styles.listItemTextNoData)}>{noDataText ?? i18n('com.dropdown.noData', {def: 'No data'})}</div>
            </div>);

        }

        return elOptions;

    }, [filteredOptions, value, focusValue, noDataText, isLoading, skeletonCount]);



    return (
        <div className={clsx(styles.root, className, {[styles.darkTheme]: isDark, [styles.reverse]: isReverse})} 
            style={style}
            onKeyDown={handleOnKeyDown}
            tabIndex={0}
            ref={rootRef}
        >
            {/*搜尋框*/}
            {isSearchEnable &&
                <input className={clsx(styles.textField, {[styles.textFieldHidden]: !isSearchEnable})}
                    type="text"
                    role="searchbox"
                    aria-label={searchFieldLabel ?? searchTextPlaceholder}
                    ref={searchRef}
                    value={keyword}
                    onChange={handleSetKeyword}
                    placeholder={searchTextPlaceholder}
                    tabIndex={-1}
                    onBlur={onSearchFieldBlur}
                    onFocus={onSearchFieldFocus}
                    onKeyDown={handleOnClean}
                    autoFocus={!checkIsMobile()}
                    {...onCompositionFn()}
                />
            }

            {/* Options */}
            <ul className={styles.list}
                ref={listRef}
                role="listbox"
                aria-multiselectable="true"
                aria-busy={isLoading ? true: undefined}
                data-reveal={isRevealing ? true: undefined}
            >
                {renderOptions()}
            </ul>

            {/* 載入中給讀屏軟體的文字 (骨架列是裝飾) */}
            {isLoading && <div className={styles.loadingStatus} role="status">{loadingText ?? i18n('com.dropdown.loading', {def: 'Loading'})}</div>}


        </div>

    );
};

export default DropdownMulti;


