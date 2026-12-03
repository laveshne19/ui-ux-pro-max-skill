<?php
/**
 * Helpers shared by the templates.
 *
 * @package shopkart
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* ------------------------------------------------------------------ icons */

function sk_icons() {
	return array(
		'bag'     => '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
		'heart'   => '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
		'user'    => '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
		'search'  => '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
		'menu'    => '<path d="M4 7h16M4 12h16M4 17h16"/>',
		'close'   => '<path d="M6 6l12 12M18 6L6 18"/>',
		'arrow'   => '<path d="M5 12h14M13 6l6 6-6 6"/>',
		'plus'    => '<path d="M12 5v14M5 12h14"/>',
		'minus'   => '<path d="M5 12h14"/>',
		'check'   => '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
		'truck'   => '<path d="M3 6h11v10H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
		'cash'    => '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
		'card'    => '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>',
		'bolt'    => '<path d="M13 3L5 13h6l-1 8 8-10h-6l1-8z"/>',
		'headset' => '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
		'mail'    => '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
		'chevron' => '<path d="M6 9l6 6 6-6"/>',
		'sliders' => '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
		'eye'     => '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
		'box'     => '<path d="M3 7l9-4 9 4v10l-9 4-9-4V7z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
		'undo'    => '<path d="M4 9h11a5 5 0 0 1 0 10H8"/><path d="M8 5L4 9l4 4"/>',
		'shield'  => '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
		'trash'   => '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
	);
}

function sk_icon( $name, $class = '' ) {
	$icons = sk_icons();
	if ( ! isset( $icons[ $name ] ) ) {
		return '';
	}
	return '<svg class="ic' . ( $class ? ' ' . esc_attr( $class ) : '' ) . '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' . $icons[ $name ] . '</svg>';
}

function sk_logo_svg() {
	return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="#C6F432"/><path d="M17.5 5.5L8.5 18h6l-1 8.5L23 14h-6l.5-8.5z" fill="#0A0D14"/></svg>';
}

/* ------------------------------------------------------------------ text */

/** Fix obvious typos in imported catalogue text. Display only, the database is untouched. */
function sk_fix( $s ) {
	$map = array(
		'/\bPowebank\b/'        => 'Powerbank',
		'/\bUniversl+y\b/'      => 'Universally',
		'/\bUniversaly\b/'      => 'Universally',
		'/\bspalsh\b/'          => 'splash',
		'/\bTransparecy\b/'     => 'Transparency',
		'/\bSatelite\b/'        => 'Satellite',
		'/\bRubbersied\b/'      => 'Rubberised',
		'/\bCalender\b/'        => 'Calendar',
		'/\bEndearvour\b/'      => 'Endeavour',
		'/\bUpto\b/'            => 'Up to',
		'/\bupto\b/'            => 'up to',
		'/\bMagsafe\b/'         => 'MagSafe',
		'/InstachargeTM/'       => 'Instacharge™',
		'/\bBoAt\b/'            => 'boAt',
		'/\bBoat\b/'            => 'boAt',
		'/\bBtv5\.3\b/'         => 'BT v5.3',
		'/\bEnx\b/'             => 'ENx',
	);
	return preg_replace( array_keys( $map ), array_values( $map ), (string) $s );
}

/** Product name split into a short title and an optional subtitle. */
function sk_title_parts( $product ) {
	$n   = sk_fix( html_entity_decode( $product->get_name(), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
	$sub = '';
	if ( mb_strlen( $n ) > 46 ) {
		$parts = preg_split( '/\s+(?:W\/|with|With)\s+/', $n, 2 );
		if ( is_array( $parts ) && count( $parts ) === 2 ) {
			$n   = trim( $parts[0] );
			$sub = trim( $parts[1] );
		}
	}
	$n = trim( preg_replace( '/\s*\([^)]*$/', '', $n ) );
	return array( $n, $sub );
}

function sk_brand_name( $product ) {
	$terms = wc_get_product_terms( $product->get_id(), 'product_brand', array( 'fields' => 'names' ) );
	if ( is_array( $terms ) && ! empty( $terms ) ) {
		return sk_fix( $terms[0] );
	}
	return '';
}

function sk_brand_link( $product ) {
	$terms = wc_get_product_terms( $product->get_id(), 'product_brand' );
	if ( is_array( $terms ) && ! empty( $terms ) ) {
		$link = get_term_link( $terms[0] );
		return is_wp_error( $link ) ? '' : $link;
	}
	return '';
}

/** Title for cards: drop a repeated brand prefix. */
function sk_card_title( $product ) {
	list( $title ) = sk_title_parts( $product );
	$brand         = sk_brand_name( $product );
	if ( $brand ) {
		$t = preg_replace( '/^' . preg_quote( $brand, '/' ) . '\s+/i', '', $title );
		if ( mb_strlen( $t ) >= 3 ) {
			return $t;
		}
	}
	return $title;
}

/** Split a product description into features, specifications and a short paragraph. */
function sk_parse_description( $product ) {
	$out = array( 'features' => array(), 'specs' => array(), 'about' => '' );
	if ( in_array( $product->get_id(), array( 61, 30 ), true ) ) {
		return $out; // These two descriptions belong to other products.
	}
	$html = $product->get_description();
	if ( '' === trim( wp_strip_all_tags( $html ) ) ) {
		$html = $product->get_short_description();
	}
	$html = preg_replace( '#</(li|p|div|h[1-6]|ul|tr)>#i', "\n", (string) $html );
	$html = preg_replace( '#<br\s*/?>#i', "\n", $html );
	$text = html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	$about = array();
	foreach ( preg_split( '/\R/u', $text ) as $line ) {
		$l = trim( preg_replace( '/\s+/u', ' ', $line ) );
		if ( '' === $l ) {
			continue;
		}
		$l = sk_fix( $l );
		if ( preg_match( '/^(product features|key features)\b[:\-\s]*$/i', $l ) ) {
			continue;
		}
		if ( preg_match( '/^([A-Za-z][A-Za-z0-9 \/&\-]{1,28}):\s*(.+)$/u', $l, $m ) ) {
			if ( mb_strlen( $m[2] ) <= 70 && mb_strlen( $l ) <= 100 ) {
				if ( strtolower( trim( $m[1] ) ) !== 'key features' ) {
					$out['specs'][] = array( trim( $m[1] ), trim( $m[2] ) );
				}
				continue;
			}
			$out['features'][] = array( 't' => trim( $m[1] ), 'd' => trim( $m[2] ) );
			continue;
		}
		if ( mb_strlen( $l ) <= 90 ) {
			$out['features'][] = array( 't' => rtrim( $l, '.' ) );
		} else {
			$about[] = $l;
		}
	}
	$out['features'] = array_slice( $out['features'], 0, 12 );
	$out['specs']    = array_slice( $out['specs'], 0, 14 );
	$out['about']    = mb_substr( implode( ' ', $about ), 0, 520 );
	return $out;
}

/** Up to two short chips for a card. */
function sk_chips( $product ) {
	$parsed = sk_parse_description( $product );
	$chips  = array();
	foreach ( $parsed['features'] as $f ) {
		if ( mb_strlen( $f['t'] ) <= 30 ) {
			$chips[] = $f['t'];
		}
		if ( count( $chips ) >= 2 ) {
			break;
		}
	}
	if ( ! $chips ) {
		foreach ( $parsed['specs'] as $s ) {
			if ( mb_strlen( $s[1] ) <= 26 ) {
				$chips[] = $s[1];
			}
			if ( count( $chips ) >= 2 ) {
				break;
			}
		}
	}
	return $chips;
}

/* ------------------------------------------------------------------ images */

/** Product photos with the studio backdrop removed ship with the theme. */
function sk_manifest() {
	static $m = null;
	if ( null === $m ) {
		$file = get_theme_file_path( 'assets/products/manifest.json' );
		$m    = file_exists( $file ) ? json_decode( (string) file_get_contents( $file ), true ) : array();
		if ( ! is_array( $m ) ) {
			$m = array();
		}
	}
	return $m;
}

function sk_primary_image( $product ) {
	$id = (string) $product->get_id();
	$m  = sk_manifest();
	if ( isset( $m[ $id ] ) ) {
		return array(
			'url'    => get_theme_file_uri( 'assets/products/p' . $id . '-0.webp' ),
			'w'      => (int) $m[ $id ][0],
			'h'      => (int) $m[ $id ][1],
			'opaque' => ! empty( $m[ $id ][2] ),
			'dark'   => ! empty( $m[ $id ][3] ),
		);
	}
	$thumb = get_post_thumbnail_id( $product->get_id() );
	if ( $thumb ) {
		$src = wp_get_attachment_image_src( $thumb, 'woocommerce_single' );
		if ( $src ) {
			return array( 'url' => $src[0], 'w' => (int) $src[1], 'h' => (int) $src[2], 'opaque' => true, 'dark' => false );
		}
	}
	return array( 'url' => wc_placeholder_img_src(), 'w' => 300, 'h' => 300, 'opaque' => true, 'dark' => false );
}

function sk_gallery_images( $product ) {
	$images = array( sk_primary_image( $product ) );
	foreach ( $product->get_gallery_image_ids() as $gid ) {
		$src = wp_get_attachment_image_src( $gid, 'woocommerce_single' );
		if ( $src ) {
			$images[] = array( 'url' => $src[0], 'w' => (int) $src[1], 'h' => (int) $src[2], 'opaque' => true, 'dark' => false );
		}
	}
	return $images;
}

function sk_img_tag( $img, $alt, $class = 'pimg', $lazy = true ) {
	return '<img class="' . esc_attr( $class . ( $img['opaque'] ? ' opaque' : '' ) ) . '" src="' . esc_url( $img['url'] ) . '" width="' . (int) $img['w'] . '" height="' . (int) $img['h'] . '" alt="' . esc_attr( $alt ) . '"' . ( $lazy ? ' loading="lazy"' : '' ) . ' decoding="async">';
}

/* ------------------------------------------------------------------ store data */

/** Payment methods that are actually switched on in WooCommerce. */
function sk_enabled_gateways() {
	$out = array();
	if ( ! function_exists( 'WC' ) || ! WC()->payment_gateways() ) {
		return $out;
	}
	foreach ( WC()->payment_gateways()->payment_gateways() as $id => $gw ) {
		if ( 'yes' === $gw->enabled ) {
			$out[ $id ] = wp_strip_all_tags( $gw->get_title() );
		}
	}
	return $out;
}

function sk_has_cod() {
	$g = sk_enabled_gateways();
	return isset( $g['cod'] );
}

function sk_categories() {
	$terms = get_terms(
		array(
			'taxonomy'   => 'product_cat',
			'hide_empty' => false,
			'parent'     => 0,
			'orderby'    => 'count',
			'order'      => 'DESC',
		)
	);
	if ( is_wp_error( $terms ) ) {
		return array();
	}
	$uncat = (int) get_option( 'default_product_cat' );
	return array_values(
		array_filter(
			$terms,
			function ( $t ) use ( $uncat ) {
				return (int) $t->term_id !== $uncat && 'uncategorized' !== $t->slug;
			}
		)
	);
}

function sk_brands() {
	if ( ! taxonomy_exists( 'product_brand' ) ) {
		return array();
	}
	$terms = get_terms( array( 'taxonomy' => 'product_brand', 'hide_empty' => true, 'orderby' => 'count', 'order' => 'DESC' ) );
	return is_wp_error( $terms ) ? array() : $terms;
}

/** A representative product for a category (the dearest one), cached for a few hours. */
function sk_rep_product( $term ) {
	$key = 'sk_rep_' . (int) $term->term_id;
	$id  = get_transient( $key );
	if ( false === $id ) {
		$ids = wc_get_products(
			array(
				'status'   => 'publish',
				'limit'    => 1,
				'category' => array( $term->slug ),
				'orderby'  => 'price',
				'order'    => 'DESC',
				'return'   => 'ids',
			)
		);
		$id = $ids ? (int) $ids[0] : 0;
		set_transient( $key, $id, 6 * HOUR_IN_SECONDS );
	}
	return $id ? wc_get_product( $id ) : null;
}

function sk_page_link( $slug ) {
	$page = get_page_by_path( $slug );
	return ( $page && 'publish' === $page->post_status ) ? get_permalink( $page ) : '';
}

function sk_money_plain( $amount ) {
	return html_entity_decode( wp_strip_all_tags( wc_price( $amount ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
}

/* ------------------------------------------------------------------ card */

function sk_card( $product, $eager = false ) {
	if ( ! $product instanceof WC_Product ) {
		return '';
	}
	$img   = sk_primary_image( $product );
	$brand = sk_brand_name( $product );
	list( $full ) = sk_title_parts( $product );
	$title = sk_card_title( $product );
	$link  = get_permalink( $product->get_id() );
	$chips = sk_chips( $product );
	$id    = $product->get_id();
	ob_start();
	?>
	<li class="pc" data-id="<?php echo (int) $id; ?>">
		<div class="pc-media<?php echo ! empty( $img['dark'] ) ? ' is-dark' : ''; ?>">
			<a href="<?php echo esc_url( $link ); ?>" tabindex="-1" aria-hidden="true"><?php echo sk_img_tag( $img, $full, 'pimg', ! $eager ); // phpcs:ignore WordPress.Security.EscapeOutput ?></a>
			<button class="pc-wish" type="button" data-wish="<?php echo (int) $id; ?>" aria-pressed="false" aria-label="<?php echo esc_attr( sprintf( __( 'Save %s to wishlist', 'shopkart' ), $full ) ); ?>"><?php echo sk_icon( 'heart' ); // phpcs:ignore ?></button>
			<button class="pc-qv" type="button" data-qv="<?php echo (int) $id; ?>" aria-label="<?php echo esc_attr( sprintf( __( 'Quick view %s', 'shopkart' ), $full ) ); ?>"><?php echo sk_icon( 'eye' ); // phpcs:ignore ?><span><?php esc_html_e( 'Quick view', 'shopkart' ); ?></span></button>
		</div>
		<div class="pc-body">
			<?php if ( $brand ) : ?><p class="pc-brand"><?php echo esc_html( $brand ); ?></p><?php endif; ?>
			<h3 class="pc-title"><a href="<?php echo esc_url( $link ); ?>"><?php echo esc_html( $title ); ?></a></h3>
			<?php if ( $chips ) : ?>
				<ul class="pc-chips"><?php foreach ( $chips as $c ) { echo '<li>' . esc_html( $c ) . '</li>'; } ?></ul>
			<?php endif; ?>
			<div class="pc-foot">
				<span class="price"><?php echo wp_kses_post( $product->get_price_html() ); ?></span>
				<?php woocommerce_template_loop_add_to_cart(); ?>
			</div>
		</div>
	</li>
	<?php
	return ob_get_clean();
}

/** Render a list of products as cards. */
function sk_cards( $products, $eager = 0 ) {
	$html = '';
	$i    = 0;
	foreach ( $products as $p ) {
		$p = $p instanceof WC_Product ? $p : wc_get_product( $p );
		if ( $p && $p->is_visible() ) {
			global $product;
			$product = $p; // The loop add to cart button reads the global product.
			$html   .= sk_card( $p, $i < $eager );
			$i++;
		}
	}
	return $html;
}

function sk_breadcrumbs( $items ) {
	echo '<nav class="wrap" aria-label="' . esc_attr__( 'Breadcrumb', 'shopkart' ) . '"><ol class="crumbs">';
	$last = count( $items ) - 1;
	foreach ( $items as $i => $it ) {
		if ( $i === $last || empty( $it[1] ) ) {
			echo '<li aria-current="page">' . esc_html( $it[0] ) . '</li>';
		} else {
			echo '<li><a href="' . esc_url( $it[1] ) . '">' . esc_html( $it[0] ) . '</a></li>';
		}
	}
	echo '</ol></nav>';
}
