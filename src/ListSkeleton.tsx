import {clsx} from 'clsx';
import {CSSProperties} from 'react';

import styles from './dropdown.module.scss';


interface IProps {
    count: number
}


/**
 * 選項載入中的骨架列：和選項同高，由上到下輪流明暗 (波浪)
 * 純裝飾，讀屏軟體讀的是 role="status" 的 loadingText
 * @param count 骨架列數
 */
const ListSkeleton = ({count}: IProps) => {
    return <>
        {Array.from({length: count}, (_, index) => {
            return <li
                key={`skeleton-${index}`}
                role="presentation"
                aria-hidden="true"
                data-skeleton=""
                className={clsx(styles.listItem, styles.listSkeleton)}
                style={{'--skeleton-index': index} as CSSProperties}
            >
                <div className={styles.listSkeletonBar}/>
            </li>;
        })}
    </>;
};

export default ListSkeleton;
