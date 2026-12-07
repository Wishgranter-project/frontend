
/**
 * The item in front the queue, is the focus for reproduction.
 *
 * It does not leave the queue until it is time for the next one.
 * So, DO NOT dequeue items to keep them in different place in memory.
 * Dequeue when it is time to move to the next song.
 */
class Queue extends Array
{
    /**
     * Instantiates a new queue.
     *
     * @public
     *
     * @param {array} items
     * Array of playlist items.
     *
     * @returns {Queue}
     * The new queue object.
     */
    static instantiate(items = [])
    {
        var queue = new Queue();
        queue.enqueue(items);
        return queue;
    }

    /**
     * Returns the first item in the queue.
     *
     * @public
     *
     * @returns {Object}
     * Queue item.
     */
    get front()
    {
        if (this[0]) {
            return this[0];
        }
        
        console.log('Queue: end reached');
        return null;
    }

    /**
     * Returns the last item in the queue.
     *
     * @public
     *
     * @returns {object}
     * Queue item.
     */
    get back()
    {
        return this.length
            ? this[this.length - 1]
            : null;
    }

    /**
     * Adds item(s) to the end of the queue.
     *
     * @public
     *
     * @param {object|array} item
     * The items to be added.
     */
    enqueue(item)
    {
        Array.isArray(item)
            ? this.enqueueMultiple(item)
            : this.enqueueSingle(item);
    }

    /**
     * Removes the item in front ( index 0 ) and returns it.
     *
     * @public
     *
     * @returns {object}
     * The removed item.
     */
    dequeue()
    {
        return this.removeIndex(0);
    }

    /**
     * Removes the item in the specified index and returns it.
     *
     * @public
     *
     * @param {int} index
     * The index to remove.
     *
     * @returns {object}
     * The removed item.
     */
    removeIndex(index)
    {
        var removedItem = this[index] || null;
        this.splice(index, 1);
        this.updatedCallback();
        return removedItem;
    }

    /**
     * Adds a new item to the very beginning of the queue.
     *
     * @public
     *
     * @param {object} item 
     * Item to be added.
     */
    cutToTheFrontOfTheLine(item)
    {
        this.cutTheLine(item, 0);
    }

    /**
     * Adds new item(s) to the specified position.
     *
     * @public
     *
     * @param {object|array} item
     * The item(s) to add to the queue.
     *
     * @param {int} index
     * The index we are aiming for.
     */
    cutTheLine(item, index = 1)
    {
        if (!Array.isArray(item)) {
            this.splice(index, 0, item);
            this.updatedCallback();
            return;
        }

        // var params = [index, 0].concat(item);
        // this.splice([...params]);
        for (var i = 0; i < item.length; i++) {
            this.cutTheLine(item[i], i);
        }

        this.updatedCallback();
    }

    /**
     * Moves a single item up or down the queue and returns it.
     *
     * @public
     *
     * @param {int} fromIndex
     * From pisition.
     * @param {int} intoIndex 
     * To this position.
     * 
     * @returns {object}
     * The moved item.
     */
    move(fromIndex, intoIndex = 0)
    {
        console.log(`movin queue item from ${fromIndex} to position ${intoIndex}`);
        var target = this.splice(fromIndex, 1)[0];
        this.splice(intoIndex, 0, target);
        this.updatedCallback();
        return target;
    }

    /**
     * Gets the position a specific item finds itself in.
     *
     * @public
     *
     * @param {object} item
     * Item we are looking for.
     *
     * @returns {Int}
     * The position where the item is located..
     */
    getPosition(item)
    {
        for (var i = 0; i < this.length; i++) {
            if (
                item == this[i] ||
                (item.uuid && this[i].uuid && item.uuid == this[i].uuid)
            ) {
                return i;
            }
        }

        return -1;
    }

    /**
     * Empties the queue.
     *
     * @public
     */
    clear()
    {
        this.splice(0, this.length);
        this.updatedCallback();
    }

    /**
     * Callback invoked when the queue's contents are updated.
     *
     * @protected
     */
    updatedCallback()
    {
        // Overwrite this.
    }

    /**
     * Adds multiple item to the queue.
     *
     * @protected
     *
     * @param {Array} items
     * Items.
     */
    enqueueMultiple(items)
    {
        this.push(...items);
        console.log('Queue: multiple items added');
        this.updatedCallback();
    }

    /**
     * Adds an item to the queue.
     *
     * @protected
     *
     * @param {object} item 
     * Item.
     */
    enqueueSingle(item)
    {
        this.push(item);
        console.log('Queue: single item added');
        this.updatedCallback();
    }
}

export default Queue;
