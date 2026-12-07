import ContextBase from './ContextBase';
import SearchHelper from '../Helper/SearchHelper';

class ContextSearch extends ContextBase
{
    /**
     * Constructor.
     *
     * @param {Api} api
     * Api to communicate with the backend.
     * @param {bool} noMore
     * Flag, indicates there is nothing more to load, no more pages.
     * @param {URLSearchParams|string} queryParams
     * Query string to use in the search.
     */
    constructor(api, noMore = false, queryParams)
    {
        super(noMore);
        this.api = api;
        this.queryParams = typeof queryParams == 'string'
            ? new URLSearchParams(queryParams)
            : queryParams;
    }

    /**
     * @inheritdoc
     */
    static id()
    {
        return 'search';
    }

    /**
     * @inheritdoc
     */
    static instantiate(data, dependencies)
    {
        return new this(
            dependencies.api,
            data.noMore,
            data.queryParams,
        );
    }

    /**
     * @inheritdoc
     */
    serialize()
    {
        return {
            id: ContextSearch.id(),
            noMore: this.noMore,
            queryParams: (this.queryParams ? this.queryParams.toString() : ''),
        };
    }

    /**
     * @inheritdoc
     */
    progress()
    {
        const page = parseInt(this.queryParams.get('page') || 1) + 1;
        this.queryParams.set('page', page);
    }

    /**
     * @inheritdoc
     */
    async request(queue)
    {
        const search = this.buildSearch();
        return search.fetch();
    }

    /**
     * Builds a search object.
     *
     * @protected
     *
     * @returns {Search}
     * The new search object.
     */
    buildSearch()
    {
        const search = this.api.manageUser().collection.searchItems();
        SearchHelper.populateSearch(search, this.queryParams);

        return search;
    }
}

export default ContextSearch;
