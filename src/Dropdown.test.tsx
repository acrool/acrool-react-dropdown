import '@testing-library/jest-dom';

import {render, screen, fireEvent, act} from '@testing-library/react';

import Dropdown from './Dropdown';
import DropdownMulti from './DropdownMulti';

const options = [
    {value: 'a', text: 'Apple'},
    {value: 'b', text: 'Banana'},
];

// jsdom does not implement scrollIntoView
beforeAll(() => {
    Element.prototype.scrollIntoView = jest.fn();
});

describe('Dropdown accessibility', () => {
    it('aria-selected marks the selected option, data-focus marks the hovered one', () => {
        render(<Dropdown options={options} value="a"/>);
        const [apple, banana] = screen.getAllByRole('option');
        expect(apple).toHaveAttribute('aria-selected', 'true');
        expect(banana).toHaveAttribute('aria-selected', 'false');

        fireEvent.mouseOver(banana);
        expect(banana).toHaveAttribute('data-focus', 'true');
        expect(banana).toHaveAttribute('aria-selected', 'false');
        expect(apple).not.toHaveAttribute('data-focus');
    });

    it('search field is a searchbox named by the placeholder, or by searchFieldLabel', () => {
        const {rerender} = render(<Dropdown options={options} isSearchEnable searchTextPlaceholder="Search fruit"/>);
        expect(screen.getByRole('searchbox', {name: 'Search fruit'})).toBeInTheDocument();

        rerender(<Dropdown options={options} isSearchEnable searchTextPlaceholder="Search fruit" searchFieldLabel="Filter"/>);
        expect(screen.getByRole('searchbox', {name: 'Filter'})).toBeInTheDocument();
    });

    it('noDataText replaces the built-in empty text', () => {
        const {rerender} = render(<Dropdown options={[]} locale="en-US"/>);
        expect(screen.getByText('No Data')).toBeInTheDocument();

        rerender(<Dropdown options={[]} locale="en-US" noDataText="Nothing matches"/>);
        expect(screen.getByText('Nothing matches')).toBeInTheDocument();
        expect(screen.queryByText('No Data')).not.toBeInTheDocument();
    });
});

describe('DropdownMulti accessibility', () => {
    it('listbox is multiselectable and aria-selected marks every selected option', () => {
        render(<DropdownMulti options={options} value={['b']}/>);
        expect(screen.getByRole('listbox')).toHaveAttribute('aria-multiselectable', 'true');
        const [apple, banana] = screen.getAllByRole('option');
        expect(apple).toHaveAttribute('aria-selected', 'false');
        expect(banana).toHaveAttribute('aria-selected', 'true');
    });

    it('supports searchFieldLabel and noDataText', () => {
        render(<DropdownMulti options={[]} isSearchEnable searchFieldLabel="Filter" noDataText="Nothing matches"/>);
        expect(screen.getByRole('searchbox', {name: 'Filter'})).toBeInTheDocument();
        expect(screen.getByText('Nothing matches')).toBeInTheDocument();
    });
});

describe('Dropdown loading', () => {
    afterEach(() => {
        jest.useRealTimers();
    });

    it('isLoading shows skeleton rows instead of options or the empty text, and announces loadingText', () => {
        const {rerender} = render(<Dropdown options={[]} locale="en-US" isLoading noDataText="Nothing matches"/>);
        const listbox = screen.getByRole('listbox');
        expect(listbox).toHaveAttribute('aria-busy', 'true');
        expect(listbox.querySelectorAll('[data-skeleton]')).toHaveLength(5);
        expect(screen.queryByText('Nothing matches')).not.toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Loading');

        rerender(<Dropdown options={options} isLoading loadingText="Fetching fruit" skeletonCount={3}/>);
        expect(screen.getByRole('status')).toHaveTextContent('Fetching fruit');
        expect(listbox.querySelectorAll('[data-skeleton]')).toHaveLength(3);
        expect(screen.queryAllByRole('option')).toHaveLength(0);
    });

    it('search field stays usable while loading', () => {
        render(<Dropdown options={[]} isLoading isSearchEnable searchTextPlaceholder="Search fruit"/>);
        const search = screen.getByRole('searchbox', {name: 'Search fruit'});
        fireEvent.change(search, {target: {value: 'ban'}});
        expect(search).toHaveValue('ban');
    });

    it('options rise in once after loading ends; later renders do not replay it', () => {
        jest.useFakeTimers();
        const {rerender} = render(<Dropdown options={[]} isLoading/>);
        const listbox = screen.getByRole('listbox');
        expect(listbox).not.toHaveAttribute('data-reveal');

        rerender(<Dropdown options={options} isLoading={false}/>);
        expect(listbox).not.toHaveAttribute('aria-busy');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.getAllByRole('option')).toHaveLength(2);
        expect(listbox).toHaveAttribute('data-reveal', 'true');

        act(() => {
            jest.advanceTimersByTime(1000);
        });
        expect(listbox).not.toHaveAttribute('data-reveal');
    });

    it('options that were never loading do not animate', () => {
        render(<Dropdown options={options}/>);
        expect(screen.getByRole('listbox')).not.toHaveAttribute('data-reveal');
    });
});

describe('DropdownMulti loading', () => {
    it('isLoading shows skeleton rows and announces loadingText; options rise in afterwards', () => {
        const {rerender} = render(<DropdownMulti options={[]} isLoading loadingText="Fetching fruit"/>);
        const listbox = screen.getByRole('listbox');
        expect(listbox).toHaveAttribute('aria-busy', 'true');
        expect(listbox.querySelectorAll('[data-skeleton]')).toHaveLength(5);
        expect(screen.getByRole('status')).toHaveTextContent('Fetching fruit');

        rerender(<DropdownMulti options={options} isLoading={false}/>);
        expect(screen.getAllByRole('option')).toHaveLength(2);
        expect(listbox).toHaveAttribute('data-reveal', 'true');
    });
});

describe('opening inside a container that is not displayed yet', () => {
    const observers: Array<{callback: () => void, isDisconnected: boolean}> = [];
    const originalHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    let height = 0;

    beforeEach(() => {
        observers.length = 0;
        height = 0;
        (Element.prototype.scrollIntoView as jest.Mock).mockClear();
        Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {configurable: true, get: () => height});
        (global as any).ResizeObserver = class {
            entry: {callback: () => void, isDisconnected: boolean};
            constructor(callback: () => void) {
                this.entry = {callback, isDisconnected: false};
                observers.push(this.entry);
            }
            observe() {}
            unobserve() {}
            disconnect() {
                this.entry.isDisconnected = true;
            }
        };
    });

    afterEach(() => {
        delete (global as any).ResizeObserver;
        if (originalHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalHeight);
    });

    it('Dropdown scrolls to the selected option again once the list gets a size', () => {
        // a host such as a popover mounts the content with display: none: scrolling has no effect at that moment
        render(<Dropdown options={options} value="b"/>);
        const scrollIntoView = Element.prototype.scrollIntoView as jest.Mock;
        scrollIntoView.mockClear();
        expect(observers).toHaveLength(1);

        // still hidden: nothing to do
        act(() => observers[0].callback());
        expect(scrollIntoView).not.toHaveBeenCalled();

        height = 120;
        act(() => observers[0].callback());
        expect(scrollIntoView).toHaveBeenCalledTimes(1);
        expect(scrollIntoView.mock.instances[0]).toBe(screen.getByRole('option', {name: 'Banana'}));
        expect(observers[0].isDisconnected).toBe(true);
    });

    it('DropdownMulti does the same for its first selected option', () => {
        render(<DropdownMulti options={options} value={['b']}/>);
        const scrollIntoView = Element.prototype.scrollIntoView as jest.Mock;
        scrollIntoView.mockClear();
        height = 120;
        act(() => observers[0].callback());
        expect(scrollIntoView.mock.instances[0]).toBe(screen.getByRole('option', {name: 'Banana'}));
    });

    it('a list that is displayed from the start does not observe', () => {
        height = 120;
        render(<Dropdown options={options} value="b"/>);
        expect(observers).toHaveLength(0);
    });
});
