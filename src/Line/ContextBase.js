/**
 * @abstract
 *
 * A queue context knows how to fetch more items.
 * It is used maily for pagination.
 */
class ContextBase
{
    /**
     * Constructor.
     *
     * @param {bool} noMore
     * Flag to indicate if there is nothing more to load, no more pages.
     */
    constructor(noMore = false)
    {
        this.noMore = noMore;
    }

    /**
     * Returns the context's id.
     *
     * @returns {string}
     * The id of the context.
     */
    static id()
    {
        return 'base';
    }

    /**
     * Instantiates a new context object.
     *
     * Implementation specific.
     *
     * @param {Object} data
     * The deserialized data.
     * @param {Object} dependencies
     * Injected dependencies, not part of the serializatited state.
     *
     * @returns {ContextBase}
     * The newly instantiate context.
     */
    static instantiate(data, dependencies)
    {
        return new this(false);
    }

    /**
     * Serializes the object.
     *
     * @returns {Object}
     * Plain representation of the object.
     */
    serialize()
    {
        return {
            id: this.constructor.id(),
            noMore: this.noMore
        };
    }

    /**
     * Retrieves more items to be added to the queue.
     *
     * @param {Queue} queue 
     * The queue.
     *
     * @returns {Promise}
     * To be resolved once the request is finished.
     */
    async fetchMore(queue)
    {
        // We reached the last page,
        // let's stop here.
        if (this.noMore) {
            return new Promise((success, fail) => 
            {
                return success({ data: [] });
            });
        }

        this.progress();

        return this.request(queue).then((response) => 
        {
            // console.log(response);
            if (!response.data || response.data.length == 0) {
                this.noMore = true;
            }

            return response;
        });
    }

    /**
     * Progress the queue.
     *
     * @protected
     * 
     * By making whatever calculations it may be needed in preparation to
     * fetch more items. Implementation specific.
     */
    progress()
    {
        // this.page += 1;
    }

    /**
     * Request more items.
     *
     * Implementation specific.
     *
     * @protected
     *
     * @param {Queue} queue 
     * Queue object.
     *
     * @returns {Promise}
     * To be resolved once the request is finished.
     */
    async request(queue)
    {
        // return this.getItemsFromSomeWHere(this.page);
    }
}

export default ContextBase;
