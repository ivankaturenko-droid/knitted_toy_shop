import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  changeMyPassword,
  getMyProfile,
  updateMyProfile,
} from '../../features/account/services/profileService.js';
import { useAuth } from '../../features/auth/hooks/useAuth.js';
import { isValidUkrainianPhone } from '../../shared/utils/phone.js';
import { splitPersonName } from '../../shared/utils/personName.js';
import { useAccountData } from '../../features/account/useAccountData.js';
import { cancelOrder as cancelOrderRequest } from '../../features/orders/services/ordersService.js';
import styles from './AccountSections.module.css';

const addressFields = [
  ['recipient', 'Ім’я та прізвище отримувача', 'name'],
  ['phone', 'Номер телефону', 'tel'],
  ['city', 'Місто', 'address-level2'],
  ['street', 'Вулиця', 'address-line1'],
  ['building', 'Номер будинку', 'address-line2'],
  ['apartment', 'Номер квартири (необов’язково)', 'address-line2'],
  ['postalCode', 'Поштовий індекс', 'postal-code'],
];

const EMPTY_PASSWORD_VALUES = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const CANCELLABLE_ORDER_STATUSES = new Set(
  ['Нове', 'Підтверджено', 'Обробляється'].map((status) =>
    status.toLocaleLowerCase('uk')
  )
);

function PasswordField({
  name,
  label,
  value,
  onChange,
  disabled,
  autoComplete,
  minLength,
}) {
  const [visible, setVisible] = useState(false);
  const inputId = `account-${name}`;
  return (
    <div className={styles.passwordField}>
      <label htmlFor={inputId}>{label}</label>
      <div className={styles.passwordInput}>
        <input
          autoComplete={autoComplete}
          disabled={disabled}
          id={inputId}
          minLength={minLength}
          name={name}
          onChange={onChange}
          required
          type={visible ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-label={`${visible ? 'Приховати' : 'Показати'} ${label.toLocaleLowerCase('uk')}`}
          aria-pressed={visible}
          className={styles.passwordVisibility}
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? 'Сховати' : 'Показати'}
        </button>
      </div>
    </div>
  );
}

function getProductImage(product) {
  if (!product?.image) return null;
  return product.image.startsWith('/')
    ? product.image
    : `/homepage/images/${encodeURIComponent(product.image)}`;
}

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Дата невідома'
    : date.toLocaleDateString('uk-UA', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
}

function OrderItems({ items, products = [] }) {
  const productById = new Map(
    products.map((product) => [String(product.id), product])
  );
  return (
    <ul className={styles.orderItems}>
      {(Array.isArray(items) ? items : []).map((item, index) => {
        const product = productById.get(String(item.productId));
        const image = getProductImage(product) || getProductImage(item);
        return (
          <li className={styles.orderItem} key={`${item.productId}-${index}`}>
            {image ? (
              <img alt="" className={styles.orderImage} src={image} />
            ) : (
              <span aria-hidden="true" className={styles.orderImageFallback}>
                🧶
              </span>
            )}
            <span>
              <strong>{item.name || product?.name || item.productId}</strong>
              <small>
                {item.quantity} шт. · {item.price} грн за одиницю
              </small>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function OverviewSection({
  user,
  orders,
  ordersLoading,
  ordersError,
  refetchOrders,
  products,
  productsLoading,
  productsError,
  refetchProducts,
  cartCount,
}) {
  const latestOrder = [...orders].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
  )[0];
  const displayName = user.name || user.email || 'друже';

  return (
    <div className={styles.sectionStack}>
      <header className={styles.welcome}>
        <div aria-hidden="true" className={styles.avatar}>
          {displayName.charAt(0).toLocaleUpperCase('uk')}
        </div>
        <div>
          <p>Раді бачити вас у нашій затишній майстерні</p>
          <h2>Вітаємо, {displayName}!</h2>
        </div>
      </header>

      <div aria-label="Статистика кабінету" className={styles.stats}>
        <article className={styles.statCard}>
          <strong>{orders.length}</strong>
          <span>Оформлених замовлень</span>
        </article>
        <article className={styles.statCard}>
          <strong>{cartCount}</strong>
          <span>Товарів у кошику</span>
        </article>
      </div>

      <section aria-labelledby="latest-order-title" className={styles.card}>
        <h2 id="latest-order-title">Останнє замовлення</h2>
        {ordersLoading ? (
          <p role="status">Завантаження замовлень…</p>
        ) : ordersError ? (
          <div role="alert">
            <p>Не вдалося завантажити замовлення: {ordersError.message}</p>
            <button
              onClick={() => refetchOrders().catch(() => {})}
              type="button"
            >
              Спробувати ще раз
            </button>
          </div>
        ) : latestOrder ? (
          <div className={styles.latestOrder}>
            <div className={styles.orderMeta}>
              <div className={styles.orderMetaDetails}>
                <strong>Замовлення №{latestOrder.id}</strong>
                <span>{formatOrderDate(latestOrder.createdAt)}</span>
              </div>
              <span className={styles.status}>
                {latestOrder.status || 'Нове'}
              </span>
            </div>
            <OrderItems items={latestOrder.items} products={products} />
            {productsError && (
              <div role="alert">
                <p>Не вдалося завантажити каталог товарів.</p>
                <button
                  onClick={() => refetchProducts().catch(() => {})}
                  type="button"
                >
                  Спробувати ще раз
                </button>
              </div>
            )}
            {productsLoading && <p role="status">Завантаження товарів…</p>}
            <div className={styles.orderFooter}>
              <strong>Разом: {latestOrder.total} грн</strong>
              <Link className="button" to="/account/orders">
                Переглянути замовлення
              </Link>
            </div>
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p>У вас ще немає замовлень. Знайдіть собі в’язаного друга!</p>
            <Link className="button" to="/catalog">
              Перейти до каталогу
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}

export function ProfileSection({ user, updateUser }) {
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState({
    firstName: '',
    patronymic: '',
    lastName: '',
    email: '',
    phone: '',
  });
  const [message, setMessage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const saveInProgress = useRef(false);

  useEffect(() => {
    let active = true;
    getMyProfile()
      .then((profile) => {
        if (!active) return;
        updateUser(profile);
        const personName = splitPersonName(profile);
        setValues({
          firstName: personName.firstName,
          patronymic: personName.patronymic,
          lastName: personName.lastName,
          email: profile.email || '',
          phone: profile.phone || '',
        });
        setLoading(false);
      })
      .catch((error) => {
        if (!active) return;
        setMessage({
          type: 'error',
          text: error.message || 'Не вдалося завантажити профіль.',
        });
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [updateUser]);

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function cancelEditing() {
    const personName = splitPersonName(user);
    setValues({
      firstName: personName.firstName,
      patronymic: personName.patronymic,
      lastName: personName.lastName,
      email: user.email || '',
      phone: user.phone || '',
    });
    setEditing(false);
    setMessage(null);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saveInProgress.current) return;
    setMessage(null);
    const firstName = values.firstName.trim();
    const patronymic = values.patronymic.trim();
    const lastName = values.lastName.trim();
    const email = values.email.trim().toLowerCase();
    const phone = values.phone.trim();
    if (!firstName) {
      setMessage({ type: 'error', text: 'Вкажіть ім’я.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage({
        type: 'error',
        text: 'Вкажіть коректну електронну адресу.',
      });
      return;
    }
    if (phone && !isValidUkrainianPhone(phone)) {
      setMessage({ type: 'error', text: 'Перевірте формат номера телефону.' });
      return;
    }

    saveInProgress.current = true;
    setSaving(true);
    try {
      const updatedUser = await updateMyProfile({
        name: firstName,
        lastName,
        patronymic,
        email,
        phone,
      });
      updateUser(updatedUser);
      setEditing(false);
      setMessage({ type: 'success', text: 'Зміни профілю збережено.' });
    } catch (error) {
      setMessage({
        type: 'error',
        text:
          error.status === 409
            ? 'Ця електронна адреса вже використовується.'
            : error.message || 'Не вдалося зберегти профіль.',
      });
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  return (
    <section className={`${styles.card} ${styles.brandCard}`}>
      <div className={styles.sectionHeading}>
        <div>
          <h2 className={styles.brandCardTitle}>Особисті дані</h2>
          <p className={styles.sectionDescription}>
            Керуйте інформацією свого профілю
          </p>
        </div>
        {!editing && (
          <button
            className={styles.textButton}
            onClick={() => {
              setMessage(null);
              setEditing(true);
            }}
            type="button"
          >
            Редагувати
          </button>
        )}
      </div>
      <form className={styles.dataForm} onSubmit={saveProfile}>
        {loading && <p role="status">Завантаження профілю…</p>}
        <label className="form-field">
          Ім’я
          <input
            autoComplete="given-name"
            disabled={!editing}
            onChange={(event) => updateField('firstName', event.target.value)}
            required
            value={values.firstName}
          />
        </label>
        <label className="form-field">
          По батькові
          <input
            autoComplete="additional-name"
            disabled={!editing}
            onChange={(event) => updateField('patronymic', event.target.value)}
            value={values.patronymic}
          />
        </label>
        <label className="form-field">
          Прізвище
          <input
            autoComplete="family-name"
            disabled={!editing}
            onChange={(event) => updateField('lastName', event.target.value)}
            value={values.lastName}
          />
        </label>
        <label className="form-field">
          Email
          <input
            autoComplete="email"
            disabled={!editing}
            onChange={(event) => updateField('email', event.target.value)}
            required
            type="email"
            value={values.email}
          />
        </label>
        <label className="form-field">
          Номер телефону
          <input
            autoComplete="tel"
            disabled={!editing}
            onChange={(event) => updateField('phone', event.target.value)}
            type="tel"
            value={values.phone}
          />
          <small>Формат: 098 123 45 67 або +380 98 123 45 67</small>
        </label>
        {message && (
          <p
            className={`${styles.message} ${styles[message.type]}`}
            role={message.type === 'error' ? 'alert' : 'status'}
          >
            {message.text}
          </p>
        )}
        {editing && (
          <div className={styles.actions}>
            <button
              className="button"
              disabled={saving || loading}
              type="submit"
            >
              {saving ? 'Збереження…' : 'Зберегти зміни'}
            </button>
            <button
              className="button button--secondary"
              disabled={saving}
              onClick={cancelEditing}
              type="button"
            >
              Скасувати
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

export function OrdersSection({
  orders,
  loading,
  error,
  refetch,
  products,
  productsError,
  refetchProducts,
  addToCart,
}) {
  const [addedOrderId, setAddedOrderId] = useState(null);
  const [cancelConfirmationId, setCancelConfirmationId] = useState(null);
  const [cancellingOrderId, setCancellingOrderId] = useState(null);
  const [cancelError, setCancelError] = useState(null);
  const feedbackTimeout = useRef(null);
  const productById = new Map(
    products.map((product) => [String(product.id), product])
  );
  const orderedOrders = [...orders].sort(
    (first, second) =>
      new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()
  );

  useEffect(
    () => () => {
      if (feedbackTimeout.current !== null) {
        window.clearTimeout(feedbackTimeout.current);
      }
    },
    []
  );

  async function reorder(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length === 0) return;

    for (const item of items) {
      const product = productById.get(String(item.productId)) || {
        ...item,
        id: item.productId,
      };
      if (!(await addToCart(product, item.quantity))) return;
    }

    setAddedOrderId(String(order.id));
    if (feedbackTimeout.current !== null) {
      window.clearTimeout(feedbackTimeout.current);
    }
    feedbackTimeout.current = window.setTimeout(() => {
      setAddedOrderId(null);
      feedbackTimeout.current = null;
    }, 1600);
  }

  async function cancelUserOrder(order) {
    const orderId = String(order.id);
    setCancelError(null);
    setCancellingOrderId(orderId);
    try {
      await cancelOrderRequest(order.id);
    } catch (requestError) {
      setCancellingOrderId(null);
      let message = requestError.message || 'Не вдалося скасувати замовлення.';
      try {
        await refetch();
      } catch (refreshError) {
        message += ` Не вдалося оновити список: ${refreshError.message}`;
      }
      setCancelError({ orderId, message });
      return;
    }

    setCancelConfirmationId(null);
    setCancellingOrderId(null);
    try {
      await refetch();
    } catch (requestError) {
      setCancelError({
        orderId,
        message: `Замовлення скасовано, але не вдалося оновити список: ${requestError.message}`,
      });
    }
  }

  return (
    <section
      className={`${styles.card} ${styles.brandCard} ${styles.sectionStack} ${styles.ordersSection}`}
    >
      <div>
        <h2 className={styles.brandCardTitle}>Мої замовлення</h2>
        <p className={styles.sectionDescription}>
          Історія ваших покупок у майстерні
        </p>
      </div>
      {loading ? (
        <p role="status">Завантаження замовлень…</p>
      ) : error ? (
        <div role="alert">
          <p>Не вдалося завантажити замовлення: {error.message}</p>
          <button onClick={() => refetch().catch(() => {})} type="button">
            Спробувати ще раз
          </button>
        </div>
      ) : orderedOrders.length === 0 ? (
        <div className={styles.emptyState}>
          <p>Поки що замовлень немає</p>
          <Link className="button" to="/catalog">
            Перейти до каталогу
          </Link>
        </div>
      ) : (
        <>
          {productsError && (
            <div role="alert">
              <p>Не вдалося завантажити зображення товарів.</p>
              <button
                onClick={() => refetchProducts().catch(() => {})}
                type="button"
              >
                Спробувати ще раз
              </button>
            </div>
          )}
          {orderedOrders.map((order) => (
            <article className={styles.orderCard} key={order.id}>
              <header className={styles.orderHeader}>
                <div>
                  <h3>Замовлення №{order.id}</h3>
                  <p>{formatOrderDate(order.createdAt)}</p>
                </div>
                <span className={styles.status}>
                  {getOrderStatus(order.status)}
                </span>
              </header>
              <OrderItems items={order.items} products={products} />
              <footer className={styles.orderFooter}>
                <strong>Разом: {order.total} грн</strong>
                <button
                  aria-live="polite"
                  className={styles.textButton}
                  onClick={() => reorder(order)}
                  type="button"
                >
                  {addedOrderId === String(order.id)
                    ? 'Додано до кошика'
                    : 'Додати товари до кошика'}
                </button>
              </footer>
              <details className={styles.orderDetails}>
                <summary>Деталі замовлення</summary>
                <p>Статус: {getOrderStatus(order.status)}</p>
                {order.delivery?.label && (
                  <p>Спосіб доставки: {order.delivery.label}</p>
                )}
                <p>
                  Адреса доставки:{' '}
                  {order.delivery?.address ||
                    order.customer?.address ||
                    'Не зазначено в замовленні'}
                </p>
                <p>
                  Отримувач:{' '}
                  {order.delivery?.recipient ||
                    order.customer?.name ||
                    'Не зазначено'}
                </p>
                <p>
                  Телефон:{' '}
                  {order.delivery?.phone ||
                    order.customer?.phone ||
                    'Не зазначено'}
                </p>
                <p>
                  Спосіб оплати:{' '}
                  {order.paymentMethod ||
                    order.customer?.paymentMethod ||
                    'Не зазначено в замовленні'}
                </p>
                {order.comment && <p>Коментар: {order.comment}</p>}
              </details>
              {CANCELLABLE_ORDER_STATUSES.has(
                String(order.status || 'Нове').toLocaleLowerCase('uk')
              ) && (
                <div className={styles.orderActions}>
                  {cancelConfirmationId === String(order.id) ? (
                    <>
                      <span>Скасувати це замовлення?</span>
                      <button
                        className="button"
                        disabled={cancellingOrderId === String(order.id)}
                        onClick={() => cancelUserOrder(order)}
                        type="button"
                      >
                        {cancellingOrderId === String(order.id)
                          ? 'Скасовуємо…'
                          : 'Підтвердити скасування'}
                      </button>
                      <button
                        className="button button--secondary"
                        disabled={cancellingOrderId === String(order.id)}
                        onClick={() => setCancelConfirmationId(null)}
                        type="button"
                      >
                        Не скасовувати
                      </button>
                    </>
                  ) : (
                    <button
                      className={styles.textButton}
                      disabled={cancellingOrderId !== null}
                      onClick={() => {
                        setCancelError(null);
                        setCancelConfirmationId(String(order.id));
                      }}
                      type="button"
                    >
                      Скасувати замовлення
                    </button>
                  )}
                  {cancelError?.orderId === String(order.id) && (
                    <p className={styles.error} role="alert">
                      {cancelError.message}
                    </p>
                  )}
                </div>
              )}
            </article>
          ))}
        </>
      )}
    </section>
  );
}

function getOrderStatus(value) {
  const statuses = [
    'Нове',
    'Підтверджено',
    'Обробляється',
    'Відправлено',
    'Виконано',
    'Скасовано',
  ];
  return (
    statuses.find(
      (status) =>
        status.toLocaleLowerCase('uk') ===
        String(value || '').toLocaleLowerCase('uk')
    ) ||
    value ||
    'Нове'
  );
}

const emptyAddress = {
  recipient: '',
  phone: '',
  city: '',
  street: '',
  building: '',
  apartment: '',
  postalCode: '',
  isDefault: false,
};

export function AddressesSection() {
  const { user } = useAuth();
  const {
    addresses,
    loading: addressesLoading,
    error: addressesError,
    refreshAddresses,
    addAddress,
    saveAddress,
    removeAddress,
    setDefaultAddress,
    getAddressLabel,
  } = useAccountData();
  const [editingId, setEditingId] = useState(null);
  const [values, setValues] = useState(emptyAddress);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const profileName = splitPersonName(user);
  const profileRecipient = [
    profileName.firstName,
    profileName.patronymic,
    profileName.lastName,
  ]
    .filter(Boolean)
    .join(' ');

  function startAddingAddress() {
    setValues({
      ...emptyAddress,
      recipient: profileRecipient,
      phone: user?.phone || '',
    });
    setEditingId('new');
    setMessage('');
  }

  function startEditing(address) {
    setValues({ ...address });
    setEditingId(address.id);
    setMessage('');
  }

  function cancelEditing() {
    setValues(emptyAddress);
    setEditingId(null);
    setMessage('');
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const phone = String(values.phone || '').trim();
    if (!phone) {
      setMessage('Вкажіть номер телефону.');
      return;
    }
    if (!isValidUkrainianPhone(phone)) {
      setMessage(
        'Введіть український номер у форматі 0981234567 або +380981234567.'
      );
      return;
    }
    const address = {
      ...values,
      recipient: values.recipient.trim(),
      phone,
      city: values.city.trim(),
      street: values.street.trim(),
      building: values.building.trim(),
      apartment: values.apartment.trim(),
      postalCode: values.postalCode.trim(),
    };
    setSaving(true);
    try {
      if (editingId === 'new') {
        await addAddress(address);
      } else {
        await saveAddress(address);
      }
      cancelEditing();
    } catch (error) {
      setMessage(error.message || 'Не вдалося зберегти адресу.');
    } finally {
      setSaving(false);
    }
  }

  async function changeDefault(addressId) {
    setMessage('');
    try {
      await setDefaultAddress(addressId);
    } catch (error) {
      setMessage(error.message || 'Не вдалося змінити основну адресу.');
    }
  }

  async function deleteAddress(addressId) {
    setMessage('');
    try {
      await removeAddress(addressId);
    } catch (error) {
      setMessage(error.message || 'Не вдалося видалити адресу.');
    }
  }

  function updateField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  return (
    <section
      className={`${styles.card} ${styles.brandCard} ${styles.sectionStack}`}
    >
      <div className={styles.sectionHeading}>
        <div>
          <h2 className={styles.brandCardTitle}>Адреси доставки</h2>
          <p className={styles.sectionDescription}>
            Збережіть адресу, щоб швидше оформлювати замовлення
          </p>
        </div>
        {!editingId && (
          <button
            className={styles.textButton}
            onClick={startAddingAddress}
            type="button"
          >
            Додати адресу
          </button>
        )}
      </div>
      {addresses.length === 0 && !editingId && (
        <p className={styles.addressEmpty}>Збережених адрес ще немає</p>
      )}
      {addressesLoading && <p role="status">Завантаження адрес…</p>}
      {addressesError && (
        <div role="alert">
          <p>Не вдалося завантажити адреси: {addressesError.message}</p>
          <button
            onClick={() => refreshAddresses().catch(() => {})}
            type="button"
          >
            Спробувати ще раз
          </button>
        </div>
      )}
      {message && (
        <p className={styles.error} role="alert">
          {message}
        </p>
      )}
      <div className={styles.addressList}>
        {addresses.map((address) => (
          <article className={styles.addressCard} key={address.id}>
            <div>
              <h3>{address.recipient}</h3>
              <p>{getAddressLabel(address)}</p>
              <p>{address.phone}</p>
              {address.isDefault && (
                <span className={styles.status}>За замовчуванням</span>
              )}
            </div>
            <div className={styles.addressActions}>
              <button
                className={styles.textButton}
                onClick={() => startEditing(address)}
                type="button"
              >
                Редагувати
              </button>
              {!address.isDefault && (
                <button
                  className={styles.textButton}
                  disabled={saving || addressesLoading}
                  onClick={() => changeDefault(address.id)}
                  type="button"
                >
                  Зробити основною
                </button>
              )}
              <button
                className={styles.textButton}
                disabled={saving || addressesLoading}
                onClick={() => deleteAddress(address.id)}
                type="button"
              >
                Видалити
              </button>
            </div>
          </article>
        ))}
      </div>
      {editingId && (
        <form className={styles.addressForm} onSubmit={save}>
          <h3>{editingId === 'new' ? 'Нова адреса' : 'Редагування адреси'}</h3>
          {addressFields.map(([field, label, autoComplete]) => (
            <label className="form-field" key={field}>
              {label}
              <input
                autoComplete={autoComplete}
                onChange={(event) => updateField(field, event.target.value)}
                maxLength={field === 'postalCode' ? 5 : undefined}
                pattern={field === 'postalCode' ? '[0-9]{5}' : undefined}
                required={!['apartment'].includes(field)}
                type={field === 'phone' ? 'tel' : 'text'}
                value={values[field]}
              />
            </label>
          ))}
          <label className={styles.checkboxField}>
            <input
              checked={Boolean(values.isDefault)}
              onChange={(event) =>
                updateField('isDefault', event.target.checked)
              }
              type="checkbox"
            />
            Зробити основною адресою
          </label>
          <div className={styles.actions}>
            <button className="button" disabled={saving} type="submit">
              {saving ? 'Збереження…' : 'Зберегти адресу'}
            </button>
            <button
              className="button button--secondary"
              disabled={saving}
              onClick={cancelEditing}
              type="button"
            >
              Скасувати
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export function SettingsSection({ user, onRequestLogout }) {
  const [passwordValues, setPasswordValues] = useState(EMPTY_PASSWORD_VALUES);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  function updatePasswordField(event) {
    const { name, value } = event.target;
    setPasswordValues((current) => ({ ...current, [name]: value }));
    setPasswordError('');
    setPasswordSuccess('');
  }

  async function submitPasswordChange(event) {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    const { currentPassword, newPassword, confirmPassword } = passwordValues;
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Заповніть усі поля.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordError('Новий пароль має містити від 8 до 128 символів.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Нові паролі не збігаються.');
      return;
    }

    setChangingPassword(true);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      setPasswordValues(EMPTY_PASSWORD_VALUES);
      setPasswordSuccess('Пароль успішно змінено.');
    } catch (error) {
      setPasswordError(error.message || 'Не вдалося змінити пароль.');
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <section
      className={`${styles.card} ${styles.brandCard} ${styles.sectionStack}`}
    >
      <div>
        <h2 className={styles.brandCardTitle}>Налаштування</h2>
        <p className={styles.sectionDescription}>
          Інформація облікового запису та безпека
        </p>
      </div>
      <dl className={styles.accountInfo}>
        <div>
          <dt>Email облікового запису</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      <div className={styles.passwordSection}>
        <h3>Зміна пароля</h3>
        <form
          className={styles.passwordForm}
          noValidate
          onSubmit={submitPasswordChange}
        >
          <PasswordField
            autoComplete="current-password"
            disabled={changingPassword}
            label="Поточний пароль"
            name="currentPassword"
            onChange={updatePasswordField}
            value={passwordValues.currentPassword}
          />
          <PasswordField
            autoComplete="new-password"
            disabled={changingPassword}
            label="Новий пароль"
            minLength={8}
            name="newPassword"
            onChange={updatePasswordField}
            value={passwordValues.newPassword}
          />
          <PasswordField
            autoComplete="new-password"
            disabled={changingPassword}
            label="Підтвердження нового пароля"
            minLength={8}
            name="confirmPassword"
            onChange={updatePasswordField}
            value={passwordValues.confirmPassword}
          />
          {passwordError && (
            <p className={styles.error} role="alert">
              {passwordError}
            </p>
          )}
          {passwordSuccess && (
            <p className={styles.passwordSuccess} role="status">
              {passwordSuccess}
            </p>
          )}
          <div className={styles.passwordActions}>
            <button
              className="button"
              disabled={changingPassword}
              type="submit"
            >
              {changingPassword ? 'Збереження…' : 'Змінити пароль'}
            </button>
          </div>
        </form>
      </div>
      <div className={styles.securityActions}>
        <button
          className="button button--secondary"
          onClick={onRequestLogout}
          type="button"
        >
          Вийти з облікового запису
        </button>
      </div>
    </section>
  );
}
