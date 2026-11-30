'use strict';
const fs = require('fs');
const path = require('path');

const PAYMENT_CONFIG_DIR = path.join(__dirname, '..', 'PaymentConfigFiles');

/**
 * The catalog shipped with this SDK: payment mean code -> absolute path of its config file.
 * Built once, from the files actually present, so that no path is ever assembled from caller
 * input. A code is looked up in this map, never concatenated onto a directory (PI-6691).
 *
 * @type {Map<String, String>}
 */
const PAYMENT_CONFIG_FILES = new Map(
    fs
        .readdirSync(PAYMENT_CONFIG_DIR)
        .filter((file) => file.endsWith('.json'))
        .map((file) => [path.basename(file, '.json'), path.join(PAYMENT_CONFIG_DIR, file)])
);

class PaymentMeanAdditionalFields {
    /**
     * Name of the SDK Class for this payment mean
     *
     * @type {String}
     * @private
     */
    _sdkClass;

    /**
     * Additional fields available for this payment mean
     * @type {Object}
     * @private
     */
    _formFields = [];

    /**
     *
     * @param {Object} [additionalFields]
     * @param {String} [additionalFields.sdkClass] Name of the SDK Class for this payment mean
     * @param {Object} [additionalFields.formFields] Additional fields available for this payment mean
     */
    constructor(additionalFields = {}) {
        this._sdkClass = additionalFields.sdkClass;
        this._formFields = additionalFields.formFields;
    }

    get sdkClass() {
        // Resolved among the classes this SDK exports, so a relative path or a traversal in
        // `sdkClass` can no longer reach `require()` (PI-6691). Required here rather than at
        // module load to keep the lookup lazy, as it was before.
        const paymentMethods = require('../Gateway/Request/PaymentMethod');

        if (typeof this._sdkClass !== 'string' || !Object.prototype.hasOwnProperty.call(paymentMethods, this._sdkClass)) {
            // An unknown name throws, as it did before when the module could not be found.
            throw new Error(`Unknown payment method class: ${String(this._sdkClass)}`);
        }

        return paymentMethods[this._sdkClass];
    }

    get formFields() {
        return this._formFields;
    }

    getLocalizedFields(language = 'en') {
        let localizedFields = {};

        for (let fieldKey in this._formFields) {
            localizedFields[fieldKey] = { ...this._formFields[fieldKey] };

            if (localizedFields[fieldKey].label) {
                localizedFields[fieldKey].label = localizedFields[fieldKey].label[language] ?? localizedFields[fieldKey].label['en'];
            }
        }

        return localizedFields;
    }
}

/**
 * The collection of all payment means handled by this SDK
 */
class PaymentMean {
    /**
     * The technical code of the payment mean
     * @type {String}
     * @private
     */
    _paymentMeanCode;

    /**
     * Human readable name of the payment mean
     * @type {String}
     * @private
     */
    _brandName;

    /**
     * Payment mean's category
     * @type {String}
     * @private
     */
    _category;

    /**
     * Short payment mean description
     * @type {String}
     * @private
     */
    _comment = '';

    /**
     * Can use 3DS security
     * @type {Boolean}
     * @private
     */
    _can3ds = false;

    /**
     * Can be used for recurring payment
     * @type {Boolean}
     * @private
     */
    _canRecurring = false;

    /**
     * Can be captured manually
     * @type {Boolean}
     * @private
     */
    _canManualCapture = false;

    /**
     * Can be captured partially
     * @type {Boolean}
     * @private
     */
    _canManualCapturePartially = false;

    /**
     * Can be refunded
     * @type {Boolean}
     * @private
     */
    _canRefund = false;

    /**
     * Can be refunded partially
     * @type {Boolean}
     * @private
     */
    _canRefundPartially = false;

    /**
     * Is the basket description required
     * @type {Boolean}
     * @private
     */
    _basketRequired = false;

    /**
     * Accepted currencies for this payment mean
     * @type {Array<String>}
     * @private
     */
    _currencies = [];

    /**
     * Accepted countries for this payment mean
     * @type {Array<String>}
     * @private
     */
    _countries = [];

    /**
     * Mandatory fields for this payment mean
     * @type {Array<Object>}
     * @private
     */
    _checkoutFieldsMandatory = [];

    /**
     * Optional fields for this payment mean
     * @type {Array<Object>}
     * @private
     */
    _additionalFields = [];

    /**
     * Payment mean priority in the payment page
     * @type {Number}
     * @private
     */
    _priority = 99;

    /**
     * Creates a new PaymentMean instance with the provided data
     * @param {Object} [paymentMeanData = {}]
     */
    constructor(paymentMeanData = {}) {
        this._paymentMeanCode = paymentMeanData.paymentMeanCode ?? paymentMeanData.productCode;
        this._brandName = paymentMeanData.brandName;
        this._category = paymentMeanData.category;
        this._comment = paymentMeanData.comment ?? '';
        this._can3ds = Boolean(paymentMeanData.can3ds);
        this._canRecurring = Boolean(paymentMeanData.canRecurring);
        this._canManualCapture = Boolean(paymentMeanData.canManualCapture);
        this._canManualCapturePartially = Boolean(paymentMeanData.canManualCapturePartially);
        this._canRefund = Boolean(paymentMeanData.canRefund);
        this._canRefundPartially = Boolean(paymentMeanData.canRefundPartially);
        this._basketRequired = Boolean(paymentMeanData.basketRequired);

        this._currencies = paymentMeanData.currencies ?? [];
        this._countries = paymentMeanData.countries ?? [];

        this._checkoutFieldsMandatory = paymentMeanData.checkoutFieldsMandatory ?? [];
        this._additionalFields = new PaymentMeanAdditionalFields(paymentMeanData.additionalFields);

        this._priority = paymentMeanData.priority ?? 99;
    }

    /**
     * The technical code of the payment mean
     * @returns {String}
     */
    get paymentMeanCode() {
        return this._paymentMeanCode;
    }

    /**
     * Human readable name of the payment mean
     * @returns {String}
     */
    get brandName() {
        return this._brandName;
    }

    /**
     * Payment mean's category
     * @returns {String}
     */
    get category() {
        return this._category;
    }

    /**
     * Short payment mean description
     * @returns {String}
     */
    get comment() {
        return this._comment;
    }

    /**
     * Can use 3DS security
     * @returns {Boolean}
     */
    get can3ds() {
        return this._can3ds;
    }

    /**
     * Can be used for recurring payment
     * @returns {Boolean}
     */
    get canRecurring() {
        return this._canRecurring;
    }

    /**
     * Can be captured manually
     * @returns {Boolean}
     */
    get canManualCapture() {
        return this._canManualCapture;
    }

    /**
     * Can be captured partially
     * @returns {Boolean}
     */
    get canManualCapturePartially() {
        return this._canManualCapturePartially;
    }

    /**
     * Can be refunded
     * @returns {Boolean}
     */
    get canRefund() {
        return this._canRefund;
    }

    /**
     * Can be refunded partially
     * @returns {Boolean}
     */
    get canRefundPartially() {
        return this._canRefundPartially;
    }

    /**
     * Is the basket description required
     * @returns {Boolean}
     */
    get basketRequired() {
        return this._basketRequired;
    }

    /**
     * Accepted currencies for this payment mean
     * @returns {Array<String>}
     */
    get currencies() {
        return this._currencies;
    }

    /**
     * Accepted countries for this payment mean
     * @returns {Array<String>}
     */
    get countries() {
        return this._countries;
    }

    /**
     * Mandatory fields for this payment mean
     * @returns {Array<String>}
     */
    get checkoutFieldsMandatory() {
        return this._checkoutFieldsMandatory;
    }

    /**
     * Optional fields for this payment mean
     * @returns {Array<String>}
     */
    get additionalFields() {
        return this._additionalFields;
    }

    /**
     * Payment mean priority in the payment page
     * @returns {Number}
     */
    get priority() {
        return this._priority;
    }

    /**
     * Returns the payment mean with the specified payment mean code, or null if the payment mean does not exist
     * @param {String} paymentMeanCode A payment mean code
     * @returns {PaymentMean|null}
     */
    static getPaymentMean(paymentMeanCode) {
        // Only a code shipped in the catalog is accepted, and only its stored path is required:
        // a value such as `../../something` is simply not a key of the map (PI-6691).
        if (typeof paymentMeanCode !== 'string' || !PAYMENT_CONFIG_FILES.has(paymentMeanCode)) {
            return null;
        }

        try {
            const paymentMeanData = require(PAYMENT_CONFIG_FILES.get(paymentMeanCode));

            return new PaymentMean(paymentMeanData);
        } catch (e) {
            return null;
        }
    }

    /**
     * Returns all payment means in the selected categories, or all payment means if no category is sent
     * @param {Array<String>} categories An array of payment means categories
     */
    static getPaymentMeans(categories = null) {
        const allData = this._getPaymentMeansData();
        let filteredData = allData.map((data) => new PaymentMean(data));

        if (categories) {
            filteredData = filteredData.filter((data) => categories.includes(data.category));
        }

        return filteredData;
    }

    static _getPaymentMeansData() {
        const allData = [];

        // Same map as getPaymentMean, so the catalog has a single source.
        for (const filePath of PAYMENT_CONFIG_FILES.values()) {
            allData.push(require(filePath));
        }

        return allData;
    }

    /**
     * Sorts payment mean code list by priority and returns associated Payment Means
     *
     * @param {Array<String>} paymentMeanList
     * @returns {Array<PaymentMean>}
     */
    static orderByPriority(paymentMeanList = []) {
        const paymentMeanSorted = [];

        if (!Array.isArray(paymentMeanList)) {
            paymentMeanList = paymentMeanList.split(',');
        }

        for (let paymentMeanCode of paymentMeanList) {
            let paymentMean = this.getPaymentMean(paymentMeanCode);

            if (!paymentMean) {
                paymentMeanSorted.push(new PaymentMean({ productCode: paymentMeanCode.trim(), priority: 99 }));
            } else {
                paymentMeanSorted.push(paymentMean);
            }
        }

        return paymentMeanSorted.sort((a, b) => {
            return a.priority < b.priority ? -1 : 1;
        });
    }
}

module.exports = PaymentMean;
