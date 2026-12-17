import '@testing-library/jest-dom';

import {render, screen, fireEvent} from '@testing-library/react';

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
